# Production Deployment Guide — EPACK EPS Academy

## 1. Environment Variables
Copy `.env.example` to `.env.local` (or set in your hosting platform):
- `NEXT_PUBLIC_APP_URL` — Public HTTPS origin (used inside generated Certificate verification QR URLs).
- `AUTH_SECRET` — Strong 64+ character cryptographically random secret for signing session JWTs.
- `DATABASE_URL` — PostgreSQL / Supabase connection URI for production database deployments.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — Optional corporate mail relay for password reset and training reminders.

## 2. Supabase / PostgreSQL Database Setup
Apply the SQL migrations in order via Supabase CLI (`supabase db push`) or `psql`:
1. `supabase/migrations/0001_initial_schema.sql` — Creates all 32 relational tables, foreign keys, indexes, and `updated_at` triggers.
2. `supabase/migrations/0002_rls_policies.sql` — Enables Row-Level Security across employee progress, attempts, XP, certificates, notifications, and audit logs.
3. `supabase/migrations/0003_seed_demo.sql` — Seeds roles and all 9 EPACK departments.

Create private Supabase Storage buckets (`public = false`) for `training-videos`, `training-subtitles`, `training-assets`, and `certificates`. Never mark training video buckets public.

## 3. Hosting on Netlify (Next.js 15 App Router Runtime)

This platform uses Next.js Server Components, Middleware, API Route Handlers, authenticated video Range streaming, server-side quiz grading, and PDF certificate generation. Because of these server features, deploy using **Netlify's Next.js Runtime** (`@netlify/plugin-nextjs`, pre-configured in `netlify.toml`) — do **not** drag-and-drop `.next/` into static Netlify Drop.

### Option A — Deploy Directly via Netlify CLI (Fastest)
```bash
cd "/home/vaayuu/Projects/eps/Training Module"
npx netlify-cli login
npx netlify-cli init     # create or link a Netlify site once
npx netlify-cli env:set AUTH_SECRET "$(openssl rand -hex 32)"
npx netlify-cli deploy --build --prod
```

### Option B — Deploy via GitHub / GitLab / Bitbucket
1. Push this project (or extract `dist/epack-eps-academy-netlify.zip`) to a Git repository.
2. In Netlify Dashboard: **Add new site → Import an existing project** and select the repo.
3. Netlify automatically detects `netlify.toml`:
   - Build command: `npm run build`
   - Publish directory: `.next`
   - Plugin: `@netlify/plugin-nextjs`
   - Node runtime: `22` (`AWS_LAMBDA_JS_RUNTIME = nodejs22.x`)
4. In **Site Configuration → Environment Variables**, set:
   - `AUTH_SECRET` — 64-character random string
   - `NEXT_PUBLIC_APP_URL` — your live `https://<site>.netlify.app` URL (used in Certificate QR verification links)
5. Click **Deploy site**.

> **Demo vs. Production Database Note on Netlify**: Out of the box, Netlify Functions run with an ephemeral `/tmp` SQLite database (`node:sqlite`), which works immediately for live demos and stakeholder reviews, while data resets across cold starts. For persistent multi-user corporate production records, apply `supabase/migrations/0001_initial_schema.sql` + `0002_rls_policies.sql` on Supabase/PostgreSQL and connect private object storage.

### Private Video Streaming on Netlify with Cloudflare R2 (Zero Egress Fees)
Because the 14 HD episode MP4s (`484 MB` total) exceed Netlify's 250 MB serverless function bundle limit, store them in a **private Cloudflare R2 bucket** (keep public access **disabled**). After verifying the employee's session, `/api/media/videos/[id]` returns a `302` redirect to a short-lived `AWS4-HMAC-SHA256` presigned R2 URL (`Cache-Control: private, no-store`), supporting smooth HTTP 206 seeking directly from R2.

1. In Cloudflare Dashboard → **R2 Object Storage**: create a private bucket (e.g., `epack-eps-videos`). Do **not** enable public r2.dev access.
2. Under **R2 → Manage R2 API Tokens**, create:
   - An **Object Read & Write** token scoped to `epack-eps-videos` for uploading from your laptop (put it in `.env.local`, never commit it).
   - An **Object Read Only** token scoped to `epack-eps-videos` for Netlify runtime (least privilege).
3. Upload all 14 videos once from your machine:
   ```bash
   # Put R2_ACCOUNT_ID, R2_BUCKET_NAME, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY in .env.local
   npm run upload:r2 -- --dry-run   # preview 14 files (484 MB)
   npm run upload:r2                # uploads & verifies HTTP 206 Range streaming
   ```
4. In Netlify Dashboard → **Site configuration → Environment variables**, set:
   - `R2_ACCOUNT_ID`
   - `R2_BUCKET_NAME`
   - `R2_ACCESS_KEY_ID` *(Read-Only token)*
   - `R2_SECRET_ACCESS_KEY` *(Read-Only token)*
   - *(Optional)* `R2_PRESIGNED_TTL_SECONDS=3600`
5. Trigger a redeploy in Netlify. Locally without `R2_*` env vars, `/api/media/videos/[id]` automatically falls back to `storage/videos/series/`.

## 4. Build & Start Production Server (Self-Hosted Node.js)
```bash
npm ci
npm run generate:demo-videos   # optional for staging demos
npm run build
npm run start
```

## 4. Backup & Recovery Plan
- Enable daily automated point-in-time recovery (PITR) snapshots on PostgreSQL / Supabase.
- Maintain versioned object backups for private training videos and approved SOP documents.
- Preserve `course_versions`, `quiz_attempts`, `certificates`, and `audit_logs` as append-only compliance records.
