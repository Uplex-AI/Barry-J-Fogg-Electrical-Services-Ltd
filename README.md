# Barry J Fogg Electrical Services

Public website and admin for **Barry J Fogg Electrical Services Ltd** (Company No. 6171832), Birkenhead. The page structure and admin workflows follow the Artisan Home Services template. The brand, copy, services, service area, hero film, and backend are Barry J Fogg’s.

The site is a Vite React app. The API is [Hono](https://hono.dev) on **Cloudflare Pages Functions**, with content in **Neon Postgres** and email through **Resend**.

## Local preview

```bash
npm install
npm run dev
```

The site is at `http://localhost:5173`. The API runs on `http://127.0.0.1:8787` and Vite proxies `/api`.

With `DATABASE_URL` unset, data is kept in memory for this process and clears when it stops.

Local admin (memory mode only):

- Email: `barry@barryfogg-electrical.co.uk`
- Password: `Fogg-Local-2873`

That password is never used when `DATABASE_URL` is set.

```bash
npm test
npm run typecheck
npm run build
npx wrangler pages functions build
```

`npm run preview` serves the built site and the API together on `0.0.0.0:$PORT` (default 3000).

## Cloudflare Pages

This is a Pages project, not a standalone Worker. `wrangler.toml` sets `pages_build_output_dir = "dist"` and does not set `main`.

API routes:

- `functions/api/[[route]].ts` — Hono via `handle(app)` from `hono/cloudflare-pages`
- `functions/sitemap.xml.ts` and `functions/robots.txt.ts` — same app

### Connect the GitHub repository

1. In the Cloudflare dashboard, open **Workers & Pages → Create → Pages → Connect to Git**.
2. Choose the GitHub repository and the production branch.
3. Build command: `npm run build`
4. Build output directory: `dist`
5. Pages will also compile the `functions/` directory. `nodejs_compat` is set in `wrangler.toml`.

### Deploy from this machine

```bash
npm run build
npx wrangler pages functions build
npx wrangler pages deploy dist --project-name=barry-fogg-electrical
```

`wrangler pages functions build` writes the compiled Functions next to the static build so `pages deploy` uploads both.

### Environment variables and secrets

In the Pages project, open **Settings → Environment variables** and add these for Production (and Preview, if you use it). Mark the secrets as encrypted:

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon **pooled** connection string (`-pooler` in the host) |
| `SESSION_SECRET` | Long random string, 32+ characters. Signs admin sessions and password-reset links |
| `RESEND_API_KEY` | Resend API key |
| `EMAIL_FROM` | Verified sender, e.g. `Barry J Fogg Electrical <notifications@your-domain>` |
| `NOTIFICATION_EMAIL` | Office inbox. Defaults to `barry@barryfogg-electrical.co.uk` |
| `APP_URL` | Public site origin, no trailing slash |
| `ADMIN_BOOTSTRAP_PASSWORD` | Used once, on an empty database, to create `barry@barryfogg-electrical.co.uk` |

From the CLI, the same values can be set as Pages secrets:

```bash
npx wrangler pages secret put DATABASE_URL --project-name=barry-fogg-electrical
npx wrangler pages secret put SESSION_SECRET --project-name=barry-fogg-electrical
npx wrangler pages secret put RESEND_API_KEY --project-name=barry-fogg-electrical
npx wrangler pages secret put EMAIL_FROM --project-name=barry-fogg-electrical
npx wrangler pages secret put NOTIFICATION_EMAIL --project-name=barry-fogg-electrical
npx wrangler pages secret put APP_URL --project-name=barry-fogg-electrical
npx wrangler pages secret put ADMIN_BOOTSTRAP_PASSWORD --project-name=barry-fogg-electrical
```

If Resend is not configured, enquiry and reset emails are **logged as previews** and are not described as sent. A failed Resend response is stored as **failed**.

Password resets: on the admin sign-in page, use “Email a reset link”. In local memory mode the API can return the link because no email is actually sent. On Neon, the link is only in the email.

Uploads are stored in Postgres and served from `/api/media/:id`. Enquiry photographs are private to a signed-in admin.

## Office facts used on the site

Barry J Fogg Electrical Services Ltd, Company No. 6171832. 164–190 Cleveland Street, Birkenhead, Wirral CH41 3QQ. 0151 647 9955. barry@barryfogg-electrical.co.uk. Monday–Thursday 08:00–16:30, Friday 08:00–15:30, closed weekends. NAPIT 2873 (Part P full scope), Alcumus SafeContractor, UKAS mark, BS 7671 18th Edition, OLEV approved EV installer, fully insured, 12-month workmanship guarantee.
