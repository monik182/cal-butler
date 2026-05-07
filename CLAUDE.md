# Cal Butler

Conversational Google Calendar agent. Users chat naturally and the app reads/creates/updates/deletes events via Claude tool use.

## Architecture

- **Frontend**: React 19 + Vite + Tailwind CSS, deployed to Cloudflare Pages (`cal-butler.pages.dev`)
- **Worker**: Cloudflare Worker with Hono framework, deployed as `cal-butler-api.monik182.workers.dev`
- **Database**: Cloudflare D1 (SQLite) for OAuth tokens and sessions
- **AI**: Claude API with tool use (5 calendar tools)
- **Auth**: Google OAuth 2.0 with state stored in D1, session token passed via URL param and stored in localStorage

## Project Structure

```
worker/src/
  index.ts              — Hono app entry, CORS middleware, route mounting
  routes/auth.ts        — Google OAuth flow (login, callback, me, logout)
  routes/chat.ts        — POST /api/chat endpoint with rate limiting
  lib/claude.ts         — Claude API client, system prompt, tool use loop
  lib/tools.ts          — 5 tool definitions + executeTool dispatcher
  lib/google-calendar.ts — Google Calendar API wrapper + token refresh
  lib/session.ts        — Cookie/Bearer session management
  lib/types.ts          — Shared TypeScript types (Env, User, Session, etc.)
  schema.sql            — D1 schema (users, sessions, oauth_states)

frontend/src/
  App.tsx               — Auth check, routes to Login or Chat
  main.tsx              — React entry point
  index.css             — Tailwind imports + dark mode config
  lib/api.ts            — API client (auto-switches base URL for dev/prod)
  components/
    LoginScreen.tsx     — Google sign-in button
    Header.tsx          — App title, dark mode toggle, sign out
    Chat.tsx            — Chat container, message state, suggestion chips
    ChatInput.tsx       — Message input with Enter-to-send
    ChatMessage.tsx     — Message bubbles with event card rendering
    EventCard.tsx       — Interactive calendar event card (links to Google Calendar)
    ConflictAlert.tsx   — Schedule conflict warning display
```

## Key Patterns

- **Cross-domain auth**: OAuth callback redirects to frontend with `?session=ID` in URL. Frontend stores in localStorage, sends as `Authorization: Bearer` header. Worker accepts both cookie and Bearer auth.
- **API base URL**: `import.meta.env.PROD` switches between relative paths (dev, Vite proxy) and full worker URL (production). The worker URL is hardcoded in `frontend/src/lib/api.ts` and `frontend/src/components/LoginScreen.tsx`.
- **ALLOWED_ORIGIN**: Comma-separated list in `wrangler.toml`. CORS and OAuth redirect use it. The `/google` endpoint stores the requesting origin in D1 so the callback redirects to the correct frontend.
- **ALLOWED_EMAILS**: Comma-separated list of authorized email addresses (set as worker secret). Only these Google accounts can complete the OAuth flow. Prevents unauthorized users from consuming Anthropic API credits.
- **Tool use loop**: `claude.ts` loops until Claude stops calling tools, collecting calendar events from tool results to return as structured data alongside the text response.

## Commands

```bash
# Worker dev
cd worker && npx wrangler dev

# Frontend dev
cd frontend && npm run dev

# Deploy worker
cd worker && npx wrangler deploy

# Deploy frontend
cd frontend && npm run build && npx wrangler pages deploy dist --project-name=cal-butler

# D1 migrations (use Cloudflare Dashboard console on free plan)
# Or with paid plan:
npx wrangler d1 execute cal-butler --remote --file=src/schema.sql
```

## Environment

Worker secrets (set via `wrangler secret put`):
- `ANTHROPIC_API_KEY`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `COOKIE_SECRET`
- `ALLOWED_EMAILS` — comma-separated list of authorized Google emails

Worker vars (in `wrangler.toml`):
- `ALLOWED_ORIGIN` — comma-separated frontend origins

## D1 Tables

- `users` — Google user info + OAuth tokens (access_token, refresh_token)
- `sessions` — session ID → user ID mapping with expiry
- `oauth_states` — CSRF state tokens with expiry and redirect_origin

## Notes

- D1 remote access requires Workers Paid plan ($5/mo). Free tier can use the D1 Console in the Cloudflare Dashboard.
- Google OAuth consent screen must have test users added (or be published) for login to work.
- The `ERR_BLOCKED_BY_CLIENT` errors in console during OAuth are from ad blockers — harmless.
- Token refresh happens automatically before each Google Calendar API call in `google-calendar.ts`.
