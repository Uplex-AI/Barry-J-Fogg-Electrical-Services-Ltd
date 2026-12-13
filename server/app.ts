import { Hono } from 'hono';
import type { Context } from 'hono';
import type {
  AdminUser,
  BlogPost,
  ContentPage,
  Enquiry,
  FaqItem,
  PromotionItem,
  ServiceItem,
  SiteSettings,
  StaffPermission,
} from '../src/shared/types';
import {
  cleanText,
  getLocalTodayYmd,
  hasPermission,
  isValidEnquiryStatus,
  normalizeSlug,
  sanitizePermissions,
  validateContactEmailInput,
  validateEnquiryInput,
} from '../src/shared/validators';
import {
  clearSessionCookie,
  hashPassword,
  isSameOrigin,
  readSessionToken,
  resetExpiry,
  resolveSecret,
  sessionCookie,
  sessionExpiry,
  sessionSecretConfigured,
  signToken,
  verifyPassword,
  verifyToken,
} from './auth';
import { LOCAL_ADMIN_NAME, SESSION_TTL_MS } from './constants';
import { MemoryDb, NeonDb } from './db';
import { enquiryMessages, resetMessage, sendEmail, toStoredStatus } from './email';
import type { AppEnv } from './env';
import { normalizeEnv, resolveAppUrl, scrubSecrets } from './env';
import { HttpError } from './errors';
import { base64ToBytes, bytesToBase64, readImageFile } from './media';
import { emptyAnalytics, newId, publicUser, Repository } from './repository';
import { buildRobotsTxt, buildSitemapXml } from './seo';

type Vars = { repo: Repository | null; env: AppEnv; user: AdminUser | null };
type AppContext = Context<{ Variables: Vars; Bindings: AppEnv }>;

function mustRepo(c: AppContext): Repository {
  const repo = c.get('repo');
  if (!repo) throw new HttpError(503, 'Database is unavailable.');
  return repo;
}

function mustUser(c: AppContext): AdminUser {
  const user = c.get('user');
  if (!user) throw new HttpError(401, 'Authentication required.');
  return user;
}

function permit(user: AdminUser, permission: StaffPermission): void {
  if (!hasPermission(user, permission)) throw new HttpError(403, 'You do not have access to that.');
}

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const value = (await request.json()) as unknown;
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    return value as Record<string, unknown>;
  } catch {
    return null;
  }
}

function officeEmail(env: AppEnv, settings: SiteSettings): string {
  return env.NOTIFICATION_EMAIL || settings.email;
}

async function deliverEnquiry(repo: Repository, env: AppEnv, enquiry: Enquiry, request: Request): Promise<Enquiry> {
  const settings = await repo.getSettings();
  const messages = enquiryMessages(settings, enquiry, resolveAppUrl(env, request), officeEmail(env, settings));
  const customer = await sendEmail(env, messages.customer);
  const office = await sendEmail(env, messages.office);
  enquiry.customerEmailStatus = toStoredStatus(customer.status);
  enquiry.artisanEmailStatus = toStoredStatus(office.status);
  enquiry.emailError = customer.error || office.error;
  enquiry.updatedAt = new Date().toISOString();
  return repo.saveEnquiry(enquiry);
}

export function createApp(bound?: AppEnv) {
  const repos = new Map<string, Promise<Repository>>();
  const attempts = new Map<string, { count: number; reset: number }>();

  function repositoryFor(env: AppEnv): Promise<Repository> {
    const key = env.DATABASE_URL || (bound ? 'memory-bound' : 'memory');
    let pending = repos.get(key);
    if (!pending) {
      const db = env.DATABASE_URL ? new NeonDb(env.DATABASE_URL) : new MemoryDb();
      const repo = new Repository(db, env);
      pending = repo
        .init()
        .then(() => repo)
        .catch((error: unknown) => {
          repos.delete(key);
          throw error;
        });
      repos.set(key, pending);
    }
    return pending;
  }

  const app = new Hono<{ Variables: Vars; Bindings: AppEnv }>();

  app.use('*', async (c, next) => {
    const env = bound ?? normalizeEnv(c.env);
    c.set('env', env);
    c.set('user', null);
    c.set('repo', null);
    if (c.req.path.startsWith('/api')) c.header('Cache-Control', 'no-store');
    c.header('X-Content-Type-Options', 'nosniff');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method) && c.req.path.startsWith('/api') && !isSameOrigin(c.req.raw)) {
      return c.json({ error: 'Cross-site request blocked.' }, 403);
    }
    if (c.req.path === '/api/health') {
      await next();
      return;
    }
    try {
      const repo = await repositoryFor(env);
      c.set('repo', repo);
      const token = readSessionToken(c.req.raw);
      if (token) {
        const payload = await verifyToken(token, resolveSecret(env), 'session');
        if (payload) {
          const stored = await repo.getUserById(payload.sub);
          if (stored && stored.isActive && stored.updatedAt === payload.pv) c.set('user', publicUser(stored));
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Database init failed.';
      return c.json({ error: 'Database is unavailable.', detail: scrubSecrets(message, env) }, 503);
    }
    await next();
  });

  app.onError((error, c) => {
    if (error instanceof HttpError) {
      return c.json({ error: error.message, fieldErrors: error.fieldErrors }, error.status as 400);
    }
    console.error(error);
    return c.json({ error: 'Something went wrong on the server.' }, 500);
  });

  app.notFound((c) => (c.req.path.startsWith('/api') ? c.json({ error: 'Not found.' }, 404) : c.text('Not found', 404)));

  app.get('/api/health', async (c) => {
    const env = c.get('env');
    try {
      const repo = await repositoryFor(env);
      const status = await repo.integrations();
      return c.json({ ok: status.databaseConnected, ...status, sessionSecretConfigured: sessionSecretConfigured(env) });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Database init failed.';
      return c.json({ ok: false, databaseConnected: false, databaseMode: env.DATABASE_URL ? 'neon' : 'local_preview_fallback', databaseMessage: scrubSecrets(message, env) }, 503);
    }
  });

  app.get('/api/public/bootstrap', async (c) => c.json(await mustRepo(c).bootstrapPublic()));

  app.post('/api/enquiries', async (c) => {
    const repo = mustRepo(c);
    const contentType = c.req.header('content-type') ?? '';
    let fields: Record<string, unknown> = {};
    const files: File[] = [];
    if (contentType.includes('multipart/form-data')) {
      const form = await c.req.formData();
      for (const [key, value] of form.entries()) {
        if (value instanceof File && key === 'photos') files.push(value);
        else if (typeof value === 'string') fields[key] = value;
      }
    } else {
      fields = (await readJson(c.req.raw)) ?? {};
    }
    const validation = validateEnquiryInput(fields, { minDateYmd: getLocalTodayYmd() });
    if (!validation.valid || !validation.data) {
      return c.json({ error: 'Please check the highlighted fields.', fieldErrors: validation.errors }, 400);
    }
    const photoMeta = [];
    for (const file of files) {
      const image = await readImageFile(file);
      const id = newId('media');
      await repo.saveMedia({
        id,
        mimeType: image.mimeType,
        originalName: image.name,
        sizeBytes: image.bytes.byteLength,
        visibility: 'private',
        dataBase64: bytesToBase64(image.bytes),
        createdAt: new Date().toISOString(),
      });
      photoMeta.push({ id, originalName: image.name, mimeType: image.mimeType, sizeBytes: image.bytes.byteLength, createdAt: new Date().toISOString() });
    }
    const timestamp = new Date().toISOString();
    let enquiry: Enquiry = {
      ...validation.data,
      id: newId('enq'),
      photos: photoMeta,
      status: 'New',
      internalNotes: [],
      customerEmailStatus: 'logged_preview',
      artisanEmailStatus: 'logged_preview',
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    enquiry = await repo.saveEnquiry(enquiry);
    enquiry = await deliverEnquiry(repo, c.get('env'), enquiry, c.req.raw);
    return c.json({
      enquiryId: enquiry.id,
      enquiry,
      emailDelivery: { customerStatus: enquiry.customerEmailStatus, artisanStatus: enquiry.artisanEmailStatus, error: enquiry.emailError },
      acknowledgement: enquiry.customerEmailStatus === 'sent' ? 'A confirmation has been emailed to you.' : 'The office has your enquiry. Email was logged rather than sent because Resend is not configured.',
    });
  });

  app.post('/api/contact', async (c) => {
    const repo = mustRepo(c);
    const body = (await readJson(c.req.raw)) ?? {};
    const validation = validateContactEmailInput(body);
    if (!validation.valid || !validation.data) {
      return c.json({ error: 'Please check the highlighted fields.', fieldErrors: validation.errors }, 400);
    }
    const [firstName, ...rest] = validation.data.name.split(/\s+/);
    const timestamp = new Date().toISOString();
    let enquiry: Enquiry = {
      id: newId('enq'),
      firstName: firstName || validation.data.name,
      lastName: rest.join(' ') || '.',
      email: validation.data.email,
      phone: validation.data.phone,
      address: '',
      serviceRequested: validation.data.subject || 'General message',
      message: validation.data.message,
      status: 'New',
      internalNotes: [],
      customerEmailStatus: 'logged_preview',
      artisanEmailStatus: 'logged_preview',
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    enquiry = await deliverEnquiry(repo, c.get('env'), await repo.saveEnquiry(enquiry), c.req.raw);
    return c.json({
      contactId: enquiry.id,
      emailDelivery: { customerStatus: enquiry.customerEmailStatus, artisanStatus: enquiry.artisanEmailStatus, error: enquiry.emailError },
      acknowledgement: 'Message received.',
    });
  });

  app.get('/api/media/:id', async (c) => serveMedia(c, c.req.param('id'), false));
  app.get('/api/admin/inquiries/:id/photos/:photoId', async (c) => {
    mustUser(c);
    permit(mustUser(c), 'inquiries');
    return serveMedia(c, c.req.param('photoId'), true);
  });

  app.get('/sitemap.xml', async (c) => {
    const data = await mustRepo(c).bootstrapPublic();
    const paths = ['/', ...data.pages.map((page) => page.slug), ...data.services.map((service) => service.slug), ...data.blogPosts.map((post) => post.slug)];
    return c.body(buildSitemapXml(resolveAppUrl(c.get('env'), c.req.raw), [...new Set(paths)]), 200, { 'Content-Type': 'application/xml; charset=utf-8' });
  });

  app.get('/robots.txt', (c) => c.body(buildRobotsTxt(resolveAppUrl(c.get('env'), c.req.raw)), 200, { 'Content-Type': 'text/plain; charset=utf-8' }));

  app.get('/api/auth/status', async (c) => {
    const repo = mustRepo(c);
    return c.json({ user: c.get('user'), needsBootstrap: await repo.needsBootstrap(), hasEnvPasscode: Boolean(c.get('env').ADMIN_BOOTSTRAP_PASSWORD) });
  });

  app.post('/api/auth/login', async (c) => {
    const repo = mustRepo(c);
    const ip = c.req.header('cf-connecting-ip') || 'local';
    const row = attempts.get(ip);
    if (row && row.reset > Date.now() && row.count >= 8) throw new HttpError(429, 'Too many sign-in attempts. Wait a few minutes and try again.');
    const body = (await readJson(c.req.raw)) ?? {};
    const email = cleanText(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const stored = await repo.getUserByEmail(email);
    const ok = stored?.isActive ? await verifyPassword(password, stored.passwordHash) : false;
    if (!stored || !ok) {
      const current = attempts.get(ip);
      if (!current || current.reset < Date.now()) attempts.set(ip, { count: 1, reset: Date.now() + 600_000 });
      else current.count += 1;
      throw new HttpError(401, 'Email or password is not correct.');
    }
    attempts.delete(ip);
    const user = publicUser(stored);
    const token = await signToken({ sub: user.id, exp: sessionExpiry(), pv: user.updatedAt, purpose: 'session' }, resolveSecret(c.get('env')));
    c.header('Set-Cookie', sessionCookie(token, new URL(c.req.url).protocol === 'https:', Math.floor(SESSION_TTL_MS / 1000)));
    return c.json({ user, token });
  });

  app.post('/api/auth/logout', (c) => {
    c.header('Set-Cookie', clearSessionCookie(new URL(c.req.url).protocol === 'https:'));
    return c.json({ ok: true });
  });

  app.post('/api/auth/bootstrap', async (c) => {
    const repo = mustRepo(c);
    if (!(await repo.needsBootstrap())) throw new HttpError(409, 'An admin account already exists.');
    const body = (await readJson(c.req.raw)) ?? {};
    const password = typeof body.password === 'string' ? body.password : '';
    const email = cleanText(body.email, 160).toLowerCase();
    if (password.length < 10) throw new HttpError(400, 'Use a password of at least 10 characters.');
    const user = await repo.createUser({
      email: email || 'barry@barryfogg-electrical.co.uk',
      displayName: cleanText(body.displayName, 80) || LOCAL_ADMIN_NAME,
      passwordHash: await hashPassword(password),
      role: 'admin',
      permissions: sanitizePermissions(['content', 'services', 'blog', 'faqs', 'promotions', 'inquiries', 'analytics']),
    });
    const token = await signToken({ sub: user.id, exp: sessionExpiry(), pv: user.updatedAt, purpose: 'session' }, resolveSecret(c.get('env')));
    return c.json({ user, token });
  });

  app.post('/api/auth/forgot', async (c) => {
    const repo = mustRepo(c);
    const env = c.get('env');
    const body = (await readJson(c.req.raw)) ?? {};
    const email = cleanText(body.email, 160).toLowerCase();
    const stored = await repo.getUserByEmail(email);
    let previewUrl: string | undefined;
    if (stored) {
      const token = await signToken({ sub: stored.id, exp: resetExpiry(), pv: stored.updatedAt, purpose: 'reset' }, resolveSecret(env));
      const resetUrl = `${resolveAppUrl(env, c.req.raw)}/admin?reset=${encodeURIComponent(token)}`;
      const settings = await repo.getSettings();
      const message = resetMessage(settings, resetUrl);
      const result = await sendEmail(env, { ...message, to: stored.email, replyTo: settings.email });
      if (!env.DATABASE_URL && result.status === 'logged_preview') previewUrl = resetUrl;
    }
    return c.json({ ok: true, message: 'If that email belongs to an admin account, a reset message has been sent or logged.', previewUrl });
  });

  app.post('/api/auth/reset', async (c) => {
    const repo = mustRepo(c);
    const body = (await readJson(c.req.raw)) ?? {};
    const token = typeof body.token === 'string' ? body.token : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const payload = await verifyToken(token, resolveSecret(c.get('env')), 'reset');
    if (!payload) throw new HttpError(400, 'This reset link is invalid or has expired.');
    if (password.length < 10) throw new HttpError(400, 'Use a password of at least 10 characters.');
    const stored = await repo.getUserById(payload.sub);
    if (!stored || stored.updatedAt !== payload.pv) throw new HttpError(400, 'This reset link is invalid or has expired.');
    await repo.updateUser(stored.id, { passwordHash: await hashPassword(password) });
    return c.json({ ok: true });
  });

  app.get('/api/admin/overview', async (c) => c.json(await mustRepo(c).overview(mustUser(c))));
  app.get('/api/admin/integrations', async (c) => {
    mustUser(c);
    return c.json({ status: await mustRepo(c).integrations() });
  });
  app.get('/api/admin/analytics', async (c) => {
    permit(mustUser(c), 'analytics');
    return c.json(emptyAnalytics(Number(c.req.query('days') || 30)));
  });
  app.get('/api/admin/audit-logs', async (c) => {
    const user = mustUser(c);
    if (user.role !== 'admin') throw new HttpError(403, 'You do not have access to that.');
    return c.json({ logs: await mustRepo(c).listAudit(Number(c.req.query('limit') || 150)) });
  });

  app.get('/api/admin/content', async (c) => {
    permit(mustUser(c), 'content');
    const repo = mustRepo(c);
    return c.json({ settings: await repo.getSettings(), pages: await repo.listPages(false) });
  });

  app.put('/api/admin/settings', async (c) => {
    const user = mustUser(c);
    permit(user, 'content');
    const body = await readJson(c.req.raw);
    if (!body) throw new HttpError(400, 'The request could not be read.');
    return c.json({ settings: await mustRepo(c).saveSettings(body as Partial<SiteSettings>, user.displayName) });
  });

  app.put('/api/admin/pages/:id', async (c) => {
    const user = mustUser(c);
    permit(user, 'content');
    const repo = mustRepo(c);
    const current = (await repo.listPages(false)).find((page) => page.id === c.req.param('id'));
    if (!current) throw new HttpError(404, 'Page not found.');
    const body = (await readJson(c.req.raw)) ?? {};
    return c.json({ page: await repo.savePage({ ...current, ...(body as Partial<ContentPage>) }, user.displayName) });
  });

  app.get('/api/admin/services', async (c) => {
    permit(mustUser(c), 'services');
    return c.json({ services: await mustRepo(c).listServices(false) });
  });

  app.post('/api/admin/services', async (c) => {
    const user = mustUser(c);
    permit(user, 'services');
    const body = (await readJson(c.req.raw)) ?? {};
    const services = await mustRepo(c).listServices(false);
    const name = cleanText(body.name, 140) || 'New service';
    const service = await mustRepo(c).saveService(
      {
        id: newId('svc'),
        slug: normalizeSlug(cleanText(body.slug, 80) || name, '/'),
        category: (body.category as ServiceItem['category']) || 'electrical',
        name,
        shortDescription: cleanText(body.shortDescription, 300),
        heroSubtitle: cleanText(body.heroSubtitle, 220),
        highlights: Array.isArray(body.highlights) ? body.highlights.map((item) => cleanText(item, 180)).filter(Boolean) : [],
        bodyParagraphs: Array.isArray(body.bodyParagraphs) ? body.bodyParagraphs.map((item) => cleanText(item, 1200)).filter(Boolean) : [],
        imageUrl: cleanText(body.imageUrl, 400),
        ctaLabel: cleanText(body.ctaLabel, 40) || 'Book a Service',
        ctaHref: cleanText(body.ctaHref, 200) || '/contact-us',
        sortOrder: services.reduce((max, item) => Math.max(max, item.sortOrder), 0) + 1,
        isFeatured: Boolean(body.isFeatured),
        isPublished: body.isPublished !== false,
        metaTitle: cleanText(body.metaTitle, 160),
        metaDescription: cleanText(body.metaDescription, 300),
        updatedAt: new Date().toISOString(),
        updatedBy: user.displayName,
      },
      user.displayName,
    );
    return c.json({ service }, 201);
  });

  app.put('/api/admin/services/reorder', async (c) => {
    const user = mustUser(c);
    permit(user, 'services');
    const body = (await readJson(c.req.raw)) ?? {};
    const orderedIds = Array.isArray(body.orderedIds) ? body.orderedIds.filter((id): id is string => typeof id === 'string') : [];
    await mustRepo(c).reorder('services', orderedIds, user.displayName);
    return c.json({ services: await mustRepo(c).listServices(false) });
  });

  app.put('/api/admin/services/:id', async (c) => {
    const user = mustUser(c);
    permit(user, 'services');
    const repo = mustRepo(c);
    const current = (await repo.listServices(false)).find((item) => item.id === c.req.param('id'));
    if (!current) throw new HttpError(404, 'Service not found.');
    const body = (await readJson(c.req.raw)) ?? {};
    return c.json({ service: await repo.saveService({ ...current, ...(body as Partial<ServiceItem>), id: current.id }, user.displayName) });
  });

  app.delete('/api/admin/services/:id', async (c) => {
    const user = mustUser(c);
    permit(user, 'services');
    await mustRepo(c).deleteService(c.req.param('id'), user.displayName);
    return c.json({ ok: true });
  });

  app.get('/api/admin/blog', async (c) => {
    permit(mustUser(c), 'blog');
    return c.json({ posts: await mustRepo(c).listPosts(false) });
  });

  app.post('/api/admin/blog', async (c) => {
    const user = mustUser(c);
    permit(user, 'blog');
    const body = (await readJson(c.req.raw)) ?? {};
    const title = cleanText(body.title, 160) || 'New article';
    const post = await mustRepo(c).savePost(
      {
        id: newId('post'),
        slug: normalizeSlug(cleanText(body.slug, 120) || title, '/post'),
        title,
        excerpt: cleanText(body.excerpt, 300),
        body: Array.isArray(body.body) ? body.body.map((item) => cleanText(item, 2000)).filter(Boolean) : [],
        category: cleanText(body.category, 80) || 'Guidance',
        featuredImage: cleanText(body.featuredImage, 400),
        imageAlt: cleanText(body.imageAlt, 180),
        seoTitle: cleanText(body.seoTitle, 160),
        seoDescription: cleanText(body.seoDescription, 300),
        publishedAt: cleanText(body.publishedAt, 20) || getLocalTodayYmd(),
        isPublished: body.isPublished !== false,
        updatedAt: new Date().toISOString(),
        updatedBy: user.displayName,
      },
      user.displayName,
    );
    return c.json({ post }, 201);
  });

  app.put('/api/admin/blog/:id', async (c) => {
    const user = mustUser(c);
    permit(user, 'blog');
    const current = (await mustRepo(c).listPosts(false)).find((item) => item.id === c.req.param('id'));
    if (!current) throw new HttpError(404, 'Article not found.');
    const body = (await readJson(c.req.raw)) ?? {};
    return c.json({ post: await mustRepo(c).savePost({ ...current, ...(body as Partial<BlogPost>), id: current.id }, user.displayName) });
  });

  app.delete('/api/admin/blog/:id', async (c) => {
    const user = mustUser(c);
    permit(user, 'blog');
    await mustRepo(c).deletePost(c.req.param('id'), user.displayName);
    return c.json({ ok: true });
  });

  app.get('/api/admin/faqs', async (c) => {
    permit(mustUser(c), 'faqs');
    return c.json({ faqs: await mustRepo(c).listFaqs(false) });
  });

  app.post('/api/admin/faqs', async (c) => {
    const user = mustUser(c);
    permit(user, 'faqs');
    const body = (await readJson(c.req.raw)) ?? {};
    const faqs = await mustRepo(c).listFaqs(false);
    const faq = await mustRepo(c).saveFaq(
      {
        id: newId('faq'),
        question: cleanText(body.question, 220),
        answer: cleanText(body.answer, 2000),
        targetPage: (body.targetPage as FaqItem['targetPage']) || 'home',
        sortOrder: faqs.reduce((max, item) => Math.max(max, item.sortOrder), 0) + 1,
        isPublished: body.isPublished !== false,
        updatedAt: new Date().toISOString(),
        updatedBy: user.displayName,
      },
      user.displayName,
    );
    return c.json({ faq }, 201);
  });

  app.put('/api/admin/faqs/reorder', async (c) => {
    const user = mustUser(c);
    permit(user, 'faqs');
    const body = (await readJson(c.req.raw)) ?? {};
    const orderedIds = Array.isArray(body.orderedIds) ? body.orderedIds.filter((id): id is string => typeof id === 'string') : [];
    await mustRepo(c).reorder('faqs', orderedIds, user.displayName);
    return c.json({ faqs: await mustRepo(c).listFaqs(false) });
  });

  app.put('/api/admin/faqs/:id', async (c) => {
    const user = mustUser(c);
    permit(user, 'faqs');
    const current = (await mustRepo(c).listFaqs(false)).find((item) => item.id === c.req.param('id'));
    if (!current) throw new HttpError(404, 'Question not found.');
    const body = (await readJson(c.req.raw)) ?? {};
    return c.json({ faq: await mustRepo(c).saveFaq({ ...current, ...(body as Partial<FaqItem>), id: current.id }, user.displayName) });
  });

  app.delete('/api/admin/faqs/:id', async (c) => {
    const user = mustUser(c);
    permit(user, 'faqs');
    await mustRepo(c).deleteFaq(c.req.param('id'), user.displayName);
    return c.json({ ok: true });
  });

  app.get('/api/admin/promotions', async (c) => {
    permit(mustUser(c), 'promotions');
    return c.json({ promotions: await mustRepo(c).listPromotions() });
  });

  app.post('/api/admin/promotions', async (c) => {
    const user = mustUser(c);
    permit(user, 'promotions');
    const body = (await readJson(c.req.raw)) ?? {};
    const promotion = await mustRepo(c).savePromotion(
      {
        id: newId('promo'),
        title: cleanText(body.title, 120),
        summary: cleanText(body.summary, 300),
        ctaLabel: cleanText(body.ctaLabel, 40) || 'Book a Service',
        ctaHref: cleanText(body.ctaHref, 200) || '/contact-us',
        imageUrl: cleanText(body.imageUrl, 400),
        isActive: Boolean(body.isActive),
        updatedAt: new Date().toISOString(),
        updatedBy: user.displayName,
      },
      user.displayName,
    );
    return c.json({ promotion }, 201);
  });

  app.put('/api/admin/promotions/:id', async (c) => {
    const user = mustUser(c);
    permit(user, 'promotions');
    const current = (await mustRepo(c).listPromotions()).find((item) => item.id === c.req.param('id'));
    if (!current) throw new HttpError(404, 'Promotion not found.');
    const body = (await readJson(c.req.raw)) ?? {};
    return c.json({ promotion: await mustRepo(c).savePromotion({ ...current, ...(body as Partial<PromotionItem>), id: current.id }, user.displayName) });
  });

  app.delete('/api/admin/promotions/:id', async (c) => {
    const user = mustUser(c);
    permit(user, 'promotions');
    await mustRepo(c).deletePromotion(c.req.param('id'), user.displayName);
    return c.json({ ok: true });
  });

  app.get('/api/admin/inquiries', async (c) => {
    permit(mustUser(c), 'inquiries');
    return c.json({ enquiries: await mustRepo(c).listEnquiries() });
  });

  app.patch('/api/admin/inquiries/:id', async (c) => {
    const user = mustUser(c);
    permit(user, 'inquiries');
    const body = (await readJson(c.req.raw)) ?? {};
    const status = typeof body.status === 'string' && isValidEnquiryStatus(body.status) ? body.status : undefined;
    const note = cleanText(body.note, 2000);
    const enquiry = await mustRepo(c).addEnquiryNote(
      c.req.param('id'),
      { id: newId('note'), authorId: user.id, authorName: user.displayName, note, createdAt: new Date().toISOString() },
      status,
      user,
    );
    return c.json({ enquiry });
  });

  app.post('/api/admin/inquiries/:id/retry-email', async (c) => {
    permit(mustUser(c), 'inquiries');
    const repo = mustRepo(c);
    const current = await repo.getEnquiry(c.req.param('id'));
    if (!current) throw new HttpError(404, 'Enquiry not found.');
    const enquiry = await deliverEnquiry(repo, c.get('env'), current, c.req.raw);
    return c.json({
      enquiry,
      emailDelivery: { customerStatus: enquiry.customerEmailStatus, artisanStatus: enquiry.artisanEmailStatus, error: enquiry.emailError },
    });
  });

  app.get('/api/admin/users', async (c) => {
    const user = mustUser(c);
    if (user.role !== 'admin') throw new HttpError(403, 'You do not have access to that.');
    return c.json({ users: await mustRepo(c).listUsers() });
  });

  app.post('/api/admin/users', async (c) => {
    const actor = mustUser(c);
    if (actor.role !== 'admin') throw new HttpError(403, 'You do not have access to that.');
    const body = (await readJson(c.req.raw)) ?? {};
    const password = typeof body.password === 'string' ? body.password : '';
    if (password.length < 10) throw new HttpError(400, 'Use a password of at least 10 characters.');
    const user = await mustRepo(c).createUser({
      email: cleanText(body.email, 160),
      displayName: cleanText(body.displayName, 80),
      passwordHash: await hashPassword(password),
      role: body.role === 'staff' ? 'staff' : 'admin',
      permissions: sanitizePermissions(body.permissions),
    });
    return c.json({ user }, 201);
  });

  app.patch('/api/admin/users/:id', async (c) => {
    const actor = mustUser(c);
    if (actor.role !== 'admin') throw new HttpError(403, 'You do not have access to that.');
    const body = (await readJson(c.req.raw)) ?? {};
    const patch: { displayName?: string; role?: 'admin' | 'staff'; permissions?: StaffPermission[]; isActive?: boolean; passwordHash?: string } = {};
    if (typeof body.displayName === 'string') patch.displayName = cleanText(body.displayName, 80);
    if (body.role === 'admin' || body.role === 'staff') patch.role = body.role;
    if (body.permissions) patch.permissions = sanitizePermissions(body.permissions);
    if (typeof body.isActive === 'boolean') patch.isActive = body.isActive;
    if (typeof body.password === 'string' && body.password) patch.passwordHash = await hashPassword(body.password);
    return c.json({ user: await mustRepo(c).updateUser(c.req.param('id'), patch) });
  });

  app.post('/api/admin/media', async (c) => {
    mustUser(c);
    const form = await c.req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) throw new HttpError(400, 'Choose an image to upload.');
    const image = await readImageFile(file);
    const id = newId('media');
    await mustRepo(c).saveMedia({
      id,
      mimeType: image.mimeType,
      originalName: image.name,
      sizeBytes: image.bytes.byteLength,
      visibility: 'public',
      dataBase64: bytesToBase64(image.bytes),
      createdAt: new Date().toISOString(),
    });
    return c.json({ id, url: `/api/media/${id}` }, 201);
  });

  return app;
}

async function serveMedia(c: AppContext, id: string, adminOnly: boolean): Promise<Response> {
  const media = await mustRepo(c).getMedia(id);
  if (!media) return c.json({ error: 'Image not found.' }, 404);
  if ((adminOnly || media.visibility === 'private') && !c.get('user')) return c.json({ error: 'Authentication required.' }, 401);
  const bytes = base64ToBytes(media.dataBase64);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Response(copy, {
    headers: {
      'Content-Type': media.mimeType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': media.visibility === 'public' ? 'public, max-age=86400' : 'private, no-store',
    },
  });
}
