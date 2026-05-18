# Facebook Auto Reply Tool

A self-hosted Facebook automation admin panel that auto-replies to comments and sends first-time Messenger DMs via Meta Graph API webhooks.

## Run & Operate (local / Replit)

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/fb-auto-reply run dev` — run the frontend (port 25093)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + TailwindCSS + shadcn/ui
- API: Express 5
- DB: PostgreSQL + Drizzle ORM (Supabase in production)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Facebook: Meta Graph API v19.0
- AI: OpenAI (Replit proxy locally, direct `OPENAI_API_KEY` in production)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contracts)
- `lib/db/src/schema/` — Drizzle schema files (settings, facebook_pages, automation_rules, processed_users, logs)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/fb-auto-reply/src/` — React frontend (pages, components)
- `api/index.ts` — Vercel serverless entry point (wraps Express app)
- `vercel.json` — Vercel deployment config

## Architecture decisions

- Single admin user — no auth, no multi-tenancy, no SaaS. One Facebook page at a time.
- Webhook handler at `POST /api/webhook` processes Facebook comment events in real-time
- First-time DM deduplication via `processed_users` table (pageId + commenterId + postId unique key)
- Settings are a singleton row — upserted on first access
- Facebook access token stored in DB (not env vars) for easy rotation via UI
- AI reply suggestions use Replit proxy in dev, standard OPENAI_API_KEY in production

## Product

- Connect a Facebook page with a long-lived Page Access Token
- Create automation rules: keyword triggers or all-comments, with optional first-time DM
- Auto-reply to comments using Meta Graph API
- Send Messenger DM to first-time commenters (with configurable delay)
- Dashboard with live stats: comments processed, DMs sent, active rules, failed requests
- Logs page with full activity history, filterable by status
- Settings: master automation toggle, per-feature toggles, webhook verify token
- AI Reply Suggestions: auto-generate reply and DM templates using OpenAI

## User preferences

- Simple, self-hosted, single admin — no subscriptions or multi-user system
- Dark professional UI like the reference design image

---

## Deploying to Vercel + Supabase

### Required Environment Variables

Set all of these in your Vercel project dashboard (Settings → Environment Variables):

| Variable | Where to get it | Required |
|---|---|---|
| `DATABASE_URL` | Supabase → Settings → Database → Connection string → "Transaction" pooler URI | Yes |
| `OPENAI_API_KEY` | platform.openai.com/api-keys | Yes (for AI suggestions) |
| `SESSION_SECRET` | Any long random string (e.g. run `openssl rand -hex 32`) | Yes |

### Getting your Supabase DATABASE_URL

1. Go to your [Supabase project](https://supabase.com/dashboard)
2. Click **Settings** → **Database**
3. Under **Connection string**, select **Transaction pooler** (best for serverless/Vercel)
4. Copy the URI — it looks like: `postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres`
5. Replace `[YOUR-PASSWORD]` with your actual database password

### Deploying

1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → New Project → Import your GitHub repo
3. Vercel auto-detects pnpm monorepo — no framework override needed
4. Add the environment variables from the table above
5. Click Deploy

The `vercel.json` at the root handles all routing:
- `/api/*` → Express serverless function (`api/index.ts`)
- `/*` → React frontend static build

### Running migrations on Supabase

After deploying, push the Drizzle schema to Supabase (run locally with your Supabase DATABASE_URL):

```bash
DATABASE_URL="postgresql://postgres.[ref]:[pass]@..." pnpm --filter @workspace/db run push
```

### Facebook webhook URL

Set your Meta App webhook callback URL to:
```
https://your-vercel-app.vercel.app/api/webhook
```

## Gotchas

- Facebook webhook URL must be: `https://your-domain.com/api/webhook`
- Webhook verify token defaults to `my_verify_token` — change it in Settings before going live
- Meta App must have permissions: pages_manage_engagement, pages_read_engagement, pages_manage_metadata, pages_messaging, pages_show_list
- Use long-lived Page Access Tokens (60 days) — exchange short-lived tokens via Graph API Explorer
- Supabase requires SSL — the DB client auto-enables SSL when connecting to Supabase
- Run `pnpm run typecheck:libs` after adding new schema files before typechecking server routes

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- Facebook Graph API docs: https://developers.facebook.com/docs/graph-api
- Supabase docs: https://supabase.com/docs
