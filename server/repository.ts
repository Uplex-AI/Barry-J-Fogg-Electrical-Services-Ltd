import type {
  AdminUser,
  AnalyticsOverview,
  AuditLogEntry,
  BlogPost,
  ContentPage,
  Enquiry,
  EnquiryNote,
  EnquiryStatus,
  FaqItem,
  IntegrationStatus,
  PromotionItem,
  PublicBootstrapPayload,
  ServiceItem,
  SiteSettings,
  StaffPermission,
  UserRole,
} from '../src/shared/types';
import {
  INITIAL_BLOG_POSTS,
  INITIAL_CONTENT_PAGES,
  INITIAL_FAQS,
  INITIAL_PROMOTION,
  INITIAL_SERVICES,
  INITIAL_SITE_SETTINGS,
  SERVICE_AREAS_DATA,
} from '../src/shared/routesCatalog';
import { ALL_STAFF_PERMISSIONS } from '../src/shared/validators';
import { hashPassword } from './auth';
import { LOCAL_ADMIN_EMAIL, LOCAL_ADMIN_NAME, LOCAL_ADMIN_PASSWORD } from './constants';
import type { Db } from './db';
import type { AppEnv } from './env';
import { scrubSecrets } from './env';
import { HttpError } from './errors';

type StoredUser = AdminUser & { passwordHash: string };

export interface MediaRecord {
  id: string;
  mimeType: string;
  originalName: string;
  sizeBytes: number;
  visibility: 'public' | 'private';
  dataBase64: string;
  createdAt: string;
}

function asRecord(value: object): Record<string, unknown> {
  return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
}

function nowIso(): string {
  return new Date().toISOString();
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replaceAll('-', '').slice(0, 12)}`;
}

export function publicUser(user: StoredUser): AdminUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    permissions: user.permissions,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export class Repository {
  private ready: Promise<void> | null = null;

  constructor(
    private readonly db: Db,
    private readonly env: AppEnv,
  ) {}

  init(): Promise<void> {
    if (!this.ready) {
      this.ready = this.seed().catch((error: unknown) => {
        this.ready = null;
        throw error;
      });
    }
    return this.ready;
  }

  private async seed(): Promise<void> {
    await this.db.init();
    await this.db.insertIfAbsent('settings', 'site', asRecord(INITIAL_SITE_SETTINGS));
    for (const page of INITIAL_CONTENT_PAGES) await this.db.insertIfAbsent('pages', page.id, asRecord(page));
    for (const service of INITIAL_SERVICES) await this.db.insertIfAbsent('services', service.id, asRecord(service));
    for (const post of INITIAL_BLOG_POSTS) await this.db.insertIfAbsent('blog', post.id, asRecord(post));
    for (const faq of INITIAL_FAQS) await this.db.insertIfAbsent('faqs', faq.id, asRecord(faq));
    await this.db.insertIfAbsent('promotions', INITIAL_PROMOTION.id, asRecord(INITIAL_PROMOTION));
    if (await this.db.get('users', 'user_barry')) return;
    const password = this.env.DATABASE_URL ? this.env.ADMIN_BOOTSTRAP_PASSWORD : LOCAL_ADMIN_PASSWORD;
    if (!password) return;
    const user: StoredUser = {
      id: 'user_barry',
      email: LOCAL_ADMIN_EMAIL,
      displayName: LOCAL_ADMIN_NAME,
      role: 'admin',
      permissions: [...ALL_STAFF_PERMISSIONS],
      isActive: true,
      passwordHash: await hashPassword(password),
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    await this.db.insertIfAbsent('users', user.id, asRecord(user));
  }

  async health(): Promise<Pick<IntegrationStatus, 'databaseConnected' | 'databaseMode' | 'databaseMessage'>> {
    try {
      await this.db.ping();
      return {
        databaseConnected: true,
        databaseMode: this.db.mode === 'neon' ? 'neon' : 'local_preview_fallback',
        databaseMessage:
          this.db.mode === 'neon'
            ? 'Connected to Neon Postgres.'
            : 'DATABASE_URL is not set. This process is using the in-memory store, which clears when the process stops.',
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Database ping failed.';
      return {
        databaseConnected: false,
        databaseMode: this.db.mode === 'neon' ? 'neon' : 'local_preview_fallback',
        databaseMessage: scrubSecrets(message, this.env),
      };
    }
  }

  async needsBootstrap(): Promise<boolean> {
    return (await this.db.list('users')).length === 0;
  }

  async getSettings(): Promise<SiteSettings> {
    const row = await this.db.get('settings', 'site');
    if (!row) throw new HttpError(500, 'Site settings are missing.');
    return row as unknown as SiteSettings;
  }

  async saveSettings(patch: Partial<SiteSettings>, actor: string): Promise<SiteSettings> {
    const next = { ...(await this.getSettings()), ...patch };
    await this.db.put('settings', 'site', asRecord(next));
    await this.audit(actor, 'update', 'settings', 'site', 'Updated website settings');
    return next;
  }

  async listPages(publishedOnly = false): Promise<ContentPage[]> {
    return (await this.rows<ContentPage>('pages'))
      .filter((page) => !publishedOnly || page.isPublished)
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  async savePage(page: ContentPage, actor: string): Promise<ContentPage> {
    const next = { ...page, updatedAt: nowIso(), updatedBy: actor };
    await this.db.put('pages', next.id, asRecord(next));
    await this.audit(actor, 'update', 'page', next.id, `Updated ${next.title}`);
    return next;
  }

  async listServices(publishedOnly = false): Promise<ServiceItem[]> {
    return (await this.rows<ServiceItem>('services'))
      .filter((item) => !publishedOnly || item.isPublished)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async saveService(service: ServiceItem, actor: string): Promise<ServiceItem> {
    const services = await this.listServices(false);
    if (services.some((item) => item.slug === service.slug && item.id !== service.id)) {
      throw new HttpError(409, 'A service with that address already exists.');
    }
    const next = { ...service, updatedAt: nowIso(), updatedBy: actor };
    await this.db.put('services', next.id, asRecord(next));
    await this.audit(actor, 'update', 'service', next.id, `Saved ${next.name}`);
    return next;
  }

  async deleteService(id: string, actor: string): Promise<void> {
    await this.db.remove('services', id);
    await this.audit(actor, 'delete', 'service', id, 'Deleted a service');
  }

  async reorder(collection: 'services' | 'faqs', orderedIds: string[], actor: string): Promise<void> {
    const items = await this.rows<{ id: string }>(collection);
    const byId = new Map(items.map((item) => [item.id, item]));
    await Promise.all(
      orderedIds.map((id, index) => {
        const item = byId.get(id);
        if (!item) return Promise.resolve();
        return this.db.put(collection, id, asRecord({ ...item, sortOrder: index + 1 }));
      }),
    );
    await this.audit(actor, 'reorder', collection, collection, `Reordered ${collection}`);
  }

  async listPosts(publishedOnly = false): Promise<BlogPost[]> {
    return (await this.rows<BlogPost>('blog'))
      .filter((post) => !publishedOnly || post.isPublished)
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  }

  async savePost(post: BlogPost, actor: string): Promise<BlogPost> {
    const posts = await this.listPosts(false);
    if (posts.some((item) => item.slug === post.slug && item.id !== post.id)) {
      throw new HttpError(409, 'An article with that address already exists.');
    }
    const next = { ...post, updatedAt: nowIso(), updatedBy: actor };
    await this.db.put('blog', next.id, asRecord(next));
    await this.audit(actor, 'update', 'blog', next.id, `Saved ${next.title}`);
    return next;
  }

  async deletePost(id: string, actor: string): Promise<void> {
    await this.db.remove('blog', id);
    await this.audit(actor, 'delete', 'blog', id, 'Deleted an article');
  }

  async listFaqs(publishedOnly = false): Promise<FaqItem[]> {
    return (await this.rows<FaqItem>('faqs'))
      .filter((item) => !publishedOnly || item.isPublished)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async saveFaq(faq: FaqItem, actor: string): Promise<FaqItem> {
    const next = { ...faq, updatedAt: nowIso(), updatedBy: actor };
    await this.db.put('faqs', next.id, asRecord(next));
    await this.audit(actor, 'update', 'faq', next.id, 'Saved a question');
    return next;
  }

  async deleteFaq(id: string, actor: string): Promise<void> {
    await this.db.remove('faqs', id);
    await this.audit(actor, 'delete', 'faq', id, 'Deleted a question');
  }

  async listPromotions(): Promise<PromotionItem[]> {
    return this.rows<PromotionItem>('promotions');
  }

  async savePromotion(item: PromotionItem, actor: string): Promise<PromotionItem> {
    const next = { ...item, updatedAt: nowIso(), updatedBy: actor };
    await this.db.put('promotions', next.id, asRecord(next));
    await this.audit(actor, 'update', 'promotion', next.id, `Saved ${next.title}`);
    return next;
  }

  async deletePromotion(id: string, actor: string): Promise<void> {
    await this.db.remove('promotions', id);
    await this.audit(actor, 'delete', 'promotion', id, 'Deleted a promotion');
  }

  async listEnquiries(): Promise<Enquiry[]> {
    return (await this.rows<Enquiry>('enquiries')).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getEnquiry(id: string): Promise<Enquiry | null> {
    const row = await this.db.get('enquiries', id);
    return row ? (row as unknown as Enquiry) : null;
  }

  async saveEnquiry(enquiry: Enquiry): Promise<Enquiry> {
    await this.db.put('enquiries', enquiry.id, asRecord(enquiry));
    return enquiry;
  }

  async addEnquiryNote(id: string, note: EnquiryNote, status?: EnquiryStatus, actor?: AdminUser): Promise<Enquiry> {
    const enquiry = await this.getEnquiry(id);
    if (!enquiry) throw new HttpError(404, 'Enquiry not found.');
    if (note.note) enquiry.internalNotes = [...(enquiry.internalNotes ?? []), note];
    if (status) {
      enquiry.status = status;
      if (actor) {
        enquiry.attendedById = actor.id;
        enquiry.attendedByName = actor.displayName;
        enquiry.attendedAt = nowIso();
      }
    }
    enquiry.updatedAt = nowIso();
    return this.saveEnquiry(enquiry);
  }

  async listUsers(): Promise<AdminUser[]> {
    return (await this.rows<StoredUser>('users')).map(publicUser);
  }

  async getUserByEmail(email: string): Promise<StoredUser | null> {
    const users = await this.rows<StoredUser>('users');
    return users.find((user) => user.email.toLowerCase() === email.toLowerCase()) ?? null;
  }

  async getUserById(id: string): Promise<StoredUser | null> {
    const row = await this.db.get('users', id);
    return row ? (row as unknown as StoredUser) : null;
  }

  async createUser(input: {
    email: string;
    displayName: string;
    passwordHash: string;
    role: UserRole;
    permissions: StaffPermission[];
  }): Promise<AdminUser> {
    const existing = await this.getUserByEmail(input.email);
    if (existing) throw new HttpError(409, 'That email already has an account.');
    const user: StoredUser = {
      id: newId('user'),
      email: input.email.toLowerCase(),
      displayName: input.displayName,
      role: input.role,
      permissions: input.permissions,
      isActive: true,
      passwordHash: input.passwordHash,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    await this.db.put('users', user.id, asRecord(user));
    return publicUser(user);
  }

  async updateUser(id: string, patch: Partial<StoredUser>): Promise<AdminUser> {
    const user = await this.getUserById(id);
    if (!user) throw new HttpError(404, 'Account not found.');
    const next = { ...user, ...patch, id, updatedAt: nowIso() };
    await this.db.put('users', id, asRecord(next));
    return publicUser(next);
  }

  async listAudit(limit = 150): Promise<AuditLogEntry[]> {
    return (await this.rows<AuditLogEntry>('audit')).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
  }

  async saveMedia(record: MediaRecord): Promise<void> {
    await this.db.put('media', record.id, asRecord(record));
  }

  async getMedia(id: string): Promise<MediaRecord | null> {
    const row = await this.db.get('media', id);
    return row ? (row as unknown as MediaRecord) : null;
  }

  async bootstrapPublic(): Promise<PublicBootstrapPayload> {
    const [settings, services, pages, blogPosts, faqs, promotions] = await Promise.all([
      this.getSettings(),
      this.listServices(true),
      this.listPages(true),
      this.listPosts(true),
      this.listFaqs(true),
      this.listPromotions(),
    ]);
    return {
      settings,
      services,
      pages,
      blogPosts,
      faqs,
      activePromotion: promotions.find((item) => item.isActive) ?? null,
      serviceAreas: SERVICE_AREAS_DATA,
    };
  }

  async overview(user: AdminUser): Promise<{
    user: AdminUser;
    integrations: IntegrationStatus;
    counts: {
      enquiriesTotal: number;
      enquiriesByStatus: Record<EnquiryStatus, number>;
      servicesPublished: number;
      servicesTotal: number;
      blogPostsPublished: number;
      faqsPublished: number;
      activePromotions: number;
    };
    recentEnquiries: Enquiry[];
    analytics: AnalyticsOverview;
  }> {
    const [enquiries, services, posts, faqs, promotions] = await Promise.all([
      this.listEnquiries(),
      this.listServices(false),
      this.listPosts(false),
      this.listFaqs(false),
      this.listPromotions(),
    ]);
    const byStatus: Record<EnquiryStatus, number> = { New: 0, Contacted: 0, Scheduled: 0, Completed: 0 };
    for (const enquiry of enquiries) byStatus[enquiry.status] += 1;
    return {
      user,
      integrations: await this.integrations(),
      counts: {
        enquiriesTotal: enquiries.length,
        enquiriesByStatus: byStatus,
        servicesPublished: services.filter((item) => item.isPublished).length,
        servicesTotal: services.length,
        blogPostsPublished: posts.filter((item) => item.isPublished).length,
        faqsPublished: faqs.filter((item) => item.isPublished).length,
        activePromotions: promotions.filter((item) => item.isActive).length,
      },
      recentEnquiries: enquiries.slice(0, 6),
      analytics: emptyAnalytics(),
    };
  }

  async integrations(): Promise<IntegrationStatus> {
    const health = await this.health();
    const settings = await this.getSettings();
    return {
      ...health,
      resendConfigured: Boolean(this.env.RESEND_API_KEY && this.env.EMAIL_FROM),
      resendFromEmail: this.env.EMAIL_FROM ?? null,
      artisanNotificationEmail: this.env.NOTIFICATION_EMAIL || settings.email,
      ga4MeasurementConfigured: Boolean(settings.ga4MeasurementId),
      ga4DataApiConfigured: false,
      paviorConfigured: false,
      whatsappConfigured: Boolean(settings.whatsappNumber),
      monitoringConfigured: false,
    };
  }

  private async audit(actorName: string, action: string, entityType: string, entityId: string, summary: string): Promise<void> {
    const entry: AuditLogEntry = {
      id: newId('audit'),
      actorId: 'staff',
      actorName,
      actorRole: 'admin',
      action,
      entityType,
      entityId,
      summary,
      createdAt: nowIso(),
    };
    await this.db.put('audit', entry.id, asRecord(entry));
  }

  private async rows<T>(collection: string): Promise<T[]> {
    return (await this.db.list(collection)) as unknown as T[];
  }
}

export function emptyAnalytics(periodDays = 30): AnalyticsOverview {
  return {
    configured: false,
    periodDays,
    propertyId: null,
    message: 'Analytics is not connected on this site.',
    totals: {
      activeUsers: null,
      pageViews: null,
      phoneClicks: null,
      emailClicks: null,
      whatsappClicks: null,
      leadSubmissions: null,
    },
    dailySeries: [],
    topPages: [],
    trafficSources: [],
  };
}
