# Unique Roof 3D Viewer

A platform for Unique Roof Pvt Ltd and Balu Engineering Works. Designers upload a self-contained 3D HTML visualisation, enter client details, and get a share URL. Clients open the URL and see the design inside a branded viewer.

## Stack

- **Next.js 15** (App Router, TypeScript) on Vercel
- **Supabase Postgres** for users, projects, files, versions, audit logs
- **Vercel Blob** (private store) for the uploaded HTML
- **bcryptjs** for password hashing, **jose** for signed session and grant cookies

## Folder structure

```
app/                  pages and route handlers
  api/                JSON API (auth, projects, designers, account)
  dashboard/          designer and admin UI (auth-guarded)
  p/[slug]/           public branded viewer (+ /unlock for password projects)
  m/[slug]/           raw design HTML, served only inside the sandboxed iframe
components/           client components (forms, managers)
lib/                  server code: db, security, sessions, storage, validation
scripts/create-admin.ts   one-time admin bootstrap
supabase/migrations/  SQL schema
tests/unit/           unit tests (node:test)
public/               logos
```

## Local development

Requirements: Node 22+, npm, access to the Supabase project and the Vercel Blob store.

```bash
git clone https://github.com/jerishgs/uniqueroof
cd uniqueroof
git checkout feature/platform
npm install
cp .env.example .env.local      # then fill in the values (see below)
npm run dev                     # http://localhost:3000
```

Next.js loads `.env.local` automatically. Local `http://` means the `Secure` cookies won't be sent by browsers, so test login on `https://` (the Vercel preview) or set up a local HTTPS proxy.

## Environment variables

| Name | Where | Notes |
|---|---|---|
| `SUPABASE_URL` | Vercel + `.env.local` | Public project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel (sensitive) + `.env.local` | Secret. Never in code or the browser |
| `SESSION_SECRET` | Vercel (sensitive) + `.env.local` | 32+ random chars. Changing it logs everyone out |
| `BLOB_READ_WRITE_TOKEN` | Vercel + `.env.local` | Created when the Blob store is linked to the project |
| `MAX_UPLOAD_MB` | optional | Default 25 |

Generate a secret with `openssl rand -base64 48`.

## Database

The schema is in `supabase/migrations/0001_initial_schema.sql`. It is already applied to project `osnajstgvhwkcnqymysj`. To set up a fresh project, open the Supabase SQL editor and run that file (or apply it with the Supabase CLI).

Row-level security is enabled on every table with no policies, so only the server (service role) can read or write. Don't expose the service role key to the browser.

## Creating the first admin

There is no public registration, and no default password exists. Run this once, locally, from a shell with the Supabase variables set:

```bash
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run create-admin -- you@example.com "Your Name"
```

The script prompts for the password (not stored anywhere) and refuses to run if an administrator already exists.

## Designer management

Admins sign in and open **Designers** to add a designer (name, email, initial password), enable or disable an account, or reset a password. Disabling takes effect on the next request. Designers can change their own password under **Settings**.

## Upload and sharing

1. Sign in, open **Projects → New project**.
2. Enter client and project details, choose the `.html` file, and pick **Public** or **Password protected** (min 12 characters, upper, lower and a digit).
3. The app stores the file privately, creates a non-guessable slug (for example `/p/kwality-coil-products-k7m4x2c9`), and shows the share link.
4. From the project page you can copy the link, change access, replace the file (the link stays the same and a new version is recorded), deactivate, or delete. Deactivating or deleting stops the link immediately.

Validation: `.html` only, size limit, valid UTF-8, must look like an HTML document with `<html>` and `<body>`, and PHP or ERB-style server templates are rejected.

## Security model

- **Sessions:** HS256-signed JWT in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie, 8 hours. Status is checked against the database on every request.
- **Passwords:** bcrypt (cost 12). Only hashes are stored.
- **Login rate limit:** 5 failures per email per 15 minutes, and 20 per IP. Stored in `login_attempts`.
- **CSRF:** state-changing requests must send an `Origin` header matching the host, and cookies are `SameSite=Lax`.
- **Authorisation:** every API handler checks the session on the server. Designers only see and edit their own projects.
- **Uploaded HTML:** served from `/m/[slug]` only to a sandboxed iframe (`sandbox="allow-scripts"`, no same-origin). Responses carry a strict CSP (only the jsDelivr and Google Fonts hosts the design needs), `no-store`, and `X-Content-Type-Options: nosniff`. Direct navigation to `/m/*` is refused.
- **Password-protected projects:** a correct password issues a 30-minute signed grant cookie scoped to that slug.
- **Storage:** private Blob, random object keys. The server streams files; no public URLs.

### Known limitations (to address before wide release)

- The design is served from the same domain as the app. The spec asks for a separate model origin. Sandboxing prevents access to the app's cookies, but a separate domain is still the stronger setup.
- Uploads go through the server (25 MB limit) rather than direct-to-storage presigned uploads.
- Supabase-js has no multi-statement transactions, so project creation uses compensating deletes.
- No Playwright end-to-end tests yet, and the security test suite is not written.
- Only the single-file HTML format is supported.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build (type checks and compiles every route) |
| `npm test` | Unit tests |
| `npm run create-admin -- <email> "<name>"` | First-admin bootstrap |

## Deployment (Vercel)

1. The Vercel project `uniqueroof` (team STAR) builds from this GitHub repo. Framework preset: **Next.js**.
2. Set the variables in the table above. Use the **Preview** target while testing, and add **Production** only when ready.
3. Pushes to a branch create a preview at `uniqueroof-git-<branch>-star-1d9f.vercel.app`. Vercel SSO protection is on for previews, so sign in to Vercel to open it.
4. **Do not merge to `main` yet.** `main` still holds only the static `index.html` (the current live PEB viewer). A Next.js build of `main` would fail and take the live site down.
5. Domain: `unique.gra-phix.in` is not yet attached. Add the DNS record (CNAME to `cname.vercel-dns.com`) and attach it in the Vercel project settings.

## Backup and restore

- **Database:** Supabase Dashboard → Database → Backups (daily on paid plans). For a manual dump: `pg_dump "$DATABASE_URL" --schema=public > backup.sql`; restore with `psql "$DATABASE_URL" < backup.sql`.
- **Files:** the HTML lives in the Vercel Blob store. Download or mirror the store with the Blob SDK's `list` and `get` (with `access: 'private'`) on a schedule. Keep the `project_files` table with it, because it maps each storage key to a project and version.

## Troubleshooting

- **"SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set"**: the variables are missing from `.env.local` or the Vercel target you're using.
- **Login works locally but cookies don't persist**: `Secure` cookies need HTTPS. Use the preview URL.
- **Viewer shows a blank frame**: check that the project is `ACTIVE`, not deleted, and that the Blob token is set.
- **Upload rejected as "does not look like an HTML document"**: the file must start with `<!DOCTYPE html>` or `<html>` and contain `<body>`.
