import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { createApp } from '../server/app';
import { currentEnv } from './env';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
};

const root = resolve('dist');
const api = createApp(currentEnv());
const app = new Hono();

app.all('/api/*', (c) => api.fetch(c.req.raw));
app.get('/sitemap.xml', (c) => api.fetch(c.req.raw));
app.get('/robots.txt', (c) => api.fetch(c.req.raw));

app.get('*', async (c) => {
  const url = new URL(c.req.url);
  const requested = decodeURIComponent(url.pathname);
  if (requested.includes('\0') || requested.includes('..')) return c.text('Bad path', 400);
  const relative = requested === '/' ? 'index.html' : requested.replace(/^\/+/, '');
  const filePath = normalize(join(root, relative));
  if (!filePath.startsWith(root + sep) && filePath !== root) return c.text('Bad path', 400);
  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error('not a file');
    const type = MIME[extname(filePath).toLowerCase()] ?? 'application/octet-stream';
    const body = await readFile(filePath);
    if (extname(filePath).toLowerCase() === '.mp4') {
      const range = c.req.header('range');
      const match = range ? /bytes=(\d+)-(\d*)/.exec(range) : null;
      if (match) {
        const start = Number(match[1]);
        const end = match[2] ? Math.min(Number(match[2]), body.byteLength - 1) : body.byteLength - 1;
        if (start <= end && start < body.byteLength) {
          const slice = body.subarray(start, end + 1);
          return new Response(slice, {
            status: 206,
            headers: {
              'Content-Type': type,
              'Content-Range': `bytes ${start}-${end}/${body.byteLength}`,
              'Accept-Ranges': 'bytes',
              'Content-Length': String(slice.byteLength),
            },
          });
        }
      }
    }
    const cache = filePath.endsWith('index.html') ? 'no-cache' : 'public, max-age=3600';
    return new Response(body, {
      headers: { 'Content-Type': type, 'Content-Length': String(body.byteLength), 'Cache-Control': cache, 'Accept-Ranges': 'bytes' },
    });
  } catch {
    const html = await readFile(join(root, 'index.html'));
    return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' } });
  }
});

const port = Number(process.env.PORT || 3000);
serve({ fetch: app.fetch, hostname: '0.0.0.0', port }, (info) => {
  console.log(`Barry J Fogg Electrical listening on http://0.0.0.0:${info.port}`);
});
