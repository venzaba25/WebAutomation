# Facebook Auto Reply Tool

A self-hosted Facebook automation admin panel that auto-replies to comments and sends first-time Messenger DMs via Meta Graph API webhooks.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/fb-auto-reply run dev` — run the frontend (port 25093)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + TailwindCSS + shadcn/ui
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Facebook: Meta Graph API v19.0

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contracts)
- `lib/db/src/schema/` — Drizzle schema files (settings, facebook_pages, automation_rules, processed_users, logs)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/fb-auto-reply/src/` — React frontend (pages, components)

## Architecture decisions

- Single admin user — no auth, no multi-tenancy, no SaaS. One Facebook page at a time.
- Webhook handler at `POST /api/webhook` processes Facebook comment events in real-time
- First-time DM deduplication via `processed_users` table (pageId + commenterId + postId unique key)
- Settings are a singleton row — upserted on first access
- Facebook access token stored in DB (not env vars) for easy rotation via UI

## Product

- Connect a Facebook page with a long-lived Page Access Token
- Create automation rules: keyword triggers or all-comments, with optional first-time DM
- Auto-reply to comments using Meta Graph API
- Send Messenger DM to first-time commenters (with configurable delay)
- Dashboard with live stats: comments processed, DMs sent, active rules, failed requests
- Logs page with full activity history, filterable by status
- Settings: master automation toggle, per-feature toggles, webhook verify token

## User preferences

- Simple, self-hosted, single admin — no subscriptions or multi-user system
- Dark professional UI like the reference design image

## Gotchas

- Facebook webhook URL must be: `https://your-domain.com/api/webhook`
- Webhook verify token defaults to `fbautoreply_verify_token` — change it in Settings
- Meta App must have permissions: pages_manage_engagement, pages_read_engagement, pages_manage_metadata, pages_messaging, pages_show_list
- Use long-lived Page Access Tokens (60 days) — exchange short-lived tokens via Graph API Explorer
- Run `pnpm run typecheck:libs` after adding new schema files before typechecking server routes

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- Facebook Graph API docs: https://developers.facebook.com/docs/graph-api
