# Cal Butler — Cloudflare Workers + Pages

## What to build

A conversational Google Calendar agent called **Cal Butler**. The user talks naturally ("what do I have tomorrow?", "move my 3pm to 5pm", "schedule lunch with Ana on Friday") and the app reads/creates/updates/deletes events via the Google Calendar API. Claude (Anthropic) orchestrates everything via tool use.

Deploy target: **Cloudflare Pages** (frontend) + **Cloudflare Workers** (API) with **D1** for token storage.

---

## Architecture

```
┌─────────────────────────────────────────┐
│  Cloudflare Pages (React SPA / PWA)     │
│  - Chat UI                              │
│  - Light/dark theme                     │
│  - Event cards with deep links          │
│  - Installable as PWA                   │
└────────────────┬────────────────────────┘
                 │ POST /api/chat { messages, timezone }
                 │ GET  /api/auth/google (redirect)
                 │ GET  /api/auth/callback
                 ▼
┌─────────────────────────────────────────┐
│  Cloudflare Worker (API)                │
│  - Google OAuth 2.0 flow                │
│  - Session management (cookie + D1)     │
│  - Claude API with tool_use             │
│  - Tool execution → Google Calendar API │
└────────────────┬────────────────────────┘
                 │
        ┌────────┴────────┐
        ▼                 ▼
  Anthropic API     Google Calendar API
  (tool_use)        (REST v3)
```

---

## Tech stack

- **Frontend**: React 18 + Vite, Tailwind CSS
- **Backend**: Cloudflare Worker (Hono framework for routing)
- **Database**: Cloudflare D1 (SQLite) for OAuth tokens
- **Auth**: Google OAuth 2.0 (handles both login + calendar permission)
- **AI**: Anthropic Claude API with tool use
- **Calendar**: Google Calendar API v3
- **PWA**: Vite PWA plugin (`vite-plugin-pwa`)

---

## Project structure

```
cal-butler/
├── worker/
│   ├── src/
│   │   ├── index.ts              # Hono app entry point
│   │   ├── routes/
│   │   │   ├── auth.ts           # Google OAuth routes
│   │   │   └── chat.ts           # Chat endpoint (Claude + tools)
│   │   ├── lib/
│   │   │   ├── google-calendar.ts # Google Calendar API wrapper
│   │   │   ├── claude.ts         # Claude API client with tool definitions
│   │   │   ├── tools.ts          # Tool definitions and executor
│   │   │   ├── session.ts        # Cookie session management
│   │   │   └── types.ts          # Shared types
│   │   └── schema.sql            # D1 schema
│   ├── wrangler.toml
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.tsx               # Main app (auth check → chat or login)
│   │   ├── components/
│   │   │   ├── Chat.tsx          # Chat container
│   │   │   ├── ChatMessage.tsx   # Message bubble (text, events, conflicts)
│   │   │   ├── EventCard.tsx     # Interactive event card with deep link
│   │   │   ├── ConflictAlert.tsx # Schedule conflict warning
│   │   │   ├── ChatInput.tsx     # Input bar
│   │   │   ├── Header.tsx        # Header with theme toggle
│   │   │   └── LoginScreen.tsx   # Google login button
│   │   ├── lib/
│   │   │   ├── api.ts            # Fetch wrapper for /api/*
│   │   │   └── theme.ts          # Light/dark theme tokens
│   │   ├── main.tsx
│   │   └── index.css             # Tailwind imports
│   ├── public/
│   │   ├── manifest.json
│   │   └── icons/                # PWA icons (192, 512)
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   └── package.json
└── README.md
```

---

## D1 Database schema (`schema.sql`)

```sql
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,                    -- Google user ID
  email TEXT NOT NULL,
  name TEXT,
  picture TEXT,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_expires_at INTEGER NOT NULL,      -- Unix timestamp
  created_at INTEGER DEFAULT (unixepoch()),
  updated_at INTEGER DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,                    -- Random session ID (stored in cookie)
  user_id TEXT NOT NULL REFERENCES users(id),
  expires_at INTEGER NOT NULL,
  created_at INTEGER DEFAULT (unixepoch())
);
```

---

## Google OAuth flow

### `GET /api/auth/google`
1. Generate a random `state` value, store in a short-lived cookie.
2. Redirect to Google's authorization URL:
   - `client_id` from env
   - `redirect_uri`: `https://<your-domain>/api/auth/callback`
   - `scope`: `openid email profile https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/calendar.events`
   - `access_type`: `offline` (to get refresh_token)
   - `prompt`: `consent` (force consent to ensure refresh_token)
   - `response_type`: `code`
   - `state`: the generated value

### `GET /api/auth/callback`
1. Verify `state` matches the cookie.
2. Exchange `code` for tokens via `POST https://oauth2.googleapis.com/token`.
3. Fetch user info via `GET https://www.googleapis.com/oauth2/v2/userinfo`.
4. Upsert user in D1 (store access_token, refresh_token, token_expires_at).
5. Create a session in D1, set session ID as `HttpOnly` / `Secure` / `SameSite=Lax` cookie.
6. Redirect to `/`.

### `GET /api/auth/me`
Return current user info from session cookie, or 401.

### `POST /api/auth/logout`
Delete session from D1, clear cookie.

### Token refresh (in `google-calendar.ts`)
Before every Google API call, check `token_expires_at`. If expired, use `refresh_token` to get a new `access_token` via `POST https://oauth2.googleapis.com/token` with `grant_type=refresh_token`. Update D1.

---

## Claude tool definitions (`tools.ts`)

Define these 5 tools in Anthropic's tool use format:

### `list_events`
```json
{
  "name": "list_events",
  "description": "List calendar events in a date range. Use for questions like 'what do I have today/tomorrow/this week'.",
  "input_schema": {
    "type": "object",
    "properties": {
      "time_min": { "type": "string", "description": "Start of range, ISO 8601 datetime" },
      "time_max": { "type": "string", "description": "End of range, ISO 8601 datetime" },
      "max_results": { "type": "number", "description": "Max events to return, default 20" }
    },
    "required": ["time_min", "time_max"]
  }
}
```
**Executes**: `GET https://www.googleapis.com/calendar/v3/calendars/primary/events` with `timeMin`, `timeMax`, `singleEvents=true`, `orderBy=startTime`.

### `get_event`
```json
{
  "name": "get_event",
  "description": "Get details of a specific event by ID.",
  "input_schema": {
    "type": "object",
    "properties": {
      "event_id": { "type": "string", "description": "The event ID" }
    },
    "required": ["event_id"]
  }
}
```
**Executes**: `GET https://www.googleapis.com/calendar/v3/calendars/primary/events/{eventId}`

### `create_event`
```json
{
  "name": "create_event",
  "description": "Create a new calendar event.",
  "input_schema": {
    "type": "object",
    "properties": {
      "summary": { "type": "string", "description": "Event title" },
      "start_datetime": { "type": "string", "description": "Start time ISO 8601" },
      "end_datetime": { "type": "string", "description": "End time ISO 8601" },
      "description": { "type": "string" },
      "location": { "type": "string" },
      "attendees": { "type": "array", "items": { "type": "string" }, "description": "Email addresses" }
    },
    "required": ["summary", "start_datetime", "end_datetime"]
  }
}
```
**Executes**: `POST https://www.googleapis.com/calendar/v3/calendars/primary/events`

### `update_event`
```json
{
  "name": "update_event",
  "description": "Update an existing event. Only include fields that need to change.",
  "input_schema": {
    "type": "object",
    "properties": {
      "event_id": { "type": "string" },
      "summary": { "type": "string" },
      "start_datetime": { "type": "string" },
      "end_datetime": { "type": "string" },
      "description": { "type": "string" },
      "location": { "type": "string" }
    },
    "required": ["event_id"]
  }
}
```
**Executes**: `PATCH https://www.googleapis.com/calendar/v3/calendars/primary/events/{eventId}`

### `delete_event`
```json
{
  "name": "delete_event",
  "description": "Delete a calendar event.",
  "input_schema": {
    "type": "object",
    "properties": {
      "event_id": { "type": "string" }
    },
    "required": ["event_id"]
  }
}
```
**Executes**: `DELETE https://www.googleapis.com/calendar/v3/calendars/primary/events/{eventId}`

---

## Chat endpoint (`POST /api/chat`)

### Request
```json
{
  "messages": [{ "role": "user", "content": "What do I have tomorrow?" }],
  "timezone": "Europe/Madrid"
}
```

### Flow (tool use loop)

```typescript
async function handleChat(messages, timezone, userAccessToken) {
  const now = new Date().toLocaleString("en-US", { timeZone: timezone, dateStyle: "full", timeStyle: "long" });

  const systemPrompt = `You are Cal Butler, a personal calendar assistant.

RIGHT NOW: ${now}
TIMEZONE: ${timezone}

Rules:
- Respond in English by default, Spanish if the user writes in Spanish.
- Calculate relative dates ("tomorrow", "next Monday") from the current time.
- If an event already passed today, mark it as done — don't say "coming up".
- Always confirm before deleting.
- To update/delete, first list_events to find the event_id.
- If user doesn't specify end time, assume 1 hour.
- If user doesn't specify date, assume today.
- When listing today's events, separate past from upcoming.

CONFLICT DETECTION:
After creating or moving an event, automatically list_events for that day and check for time overlaps. If conflicts exist, warn the user with event names, times, and overlap duration. Suggest rescheduling.`;

  let apiMessages = [...messages];
  let response;

  // Tool use loop — Claude may call multiple tools
  while (true) {
    response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      system: systemPrompt,
      messages: apiMessages,
      tools: TOOL_DEFINITIONS,
    });

    // If Claude wants to use a tool
    if (response.stop_reason === "tool_use") {
      const toolUseBlocks = response.content.filter(b => b.type === "tool_use");

      // Add assistant's response (with tool_use blocks) to messages
      apiMessages.push({ role: "assistant", content: response.content });

      // Execute each tool and collect results
      const toolResults = [];
      for (const toolUse of toolUseBlocks) {
        const result = await executeTool(toolUse.name, toolUse.input, userAccessToken);
        toolResults.push({
          type: "tool_result",
          tool_use_id: toolUse.id,
          content: JSON.stringify(result),
        });
      }

      // Add tool results to messages
      apiMessages.push({ role: "user", content: toolResults });
      continue; // Let Claude process the results
    }

    // Claude gave a final text response — we're done
    break;
  }

  return response;
}
```

### Response processing

The Worker returns the final response to the frontend. The frontend receives:
- Text content from Claude (natural language summary)
- Structured event data extracted from tool results during the loop

The Worker should return:
```json
{
  "text": "Here's your day tomorrow...",
  "events": [...],     // Extracted from Google Calendar API responses during tool calls
  "conflicts": [...]   // Detected by Claude in its response, or null
}
```

To build this, during the tool use loop, collect any Google Calendar event data returned by `list_events` and `create_event` tool calls. Pass both the text and structured data back to the frontend.

---

## Frontend design

### Theme (light = default)
- **Background**: Off-white/cream `#F8F6F1`, NOT pure white
- **Accent**: Purple `#6B5CE7`
- **Cards**: `rgba(255,255,255,0.65)` with subtle border
- **User bubbles**: Purple gradient
- **Assistant bubbles**: Subtle transparent
- **Dark mode**: Deep navy `#0d0b1a` with purple accents

### Event cards
Each event renders as an interactive card:
- Left color bar (rotating colors per event)
- Title, date, time with clock icon
- Location with pin icon (if present)
- External link icon on the right
- **The entire card is an `<a>` tag linking to `event.htmlLink`** — tapping opens the event directly in Google Calendar

### Conflict alerts
Red-toned card showing:
- Warning icon + "Schedule conflict detected"
- The new event name and time
- Each conflicting event as a sub-card with overlap duration badge
- Conflicting event cards also link to Google Calendar

### Empty state
- Calendar icon centered
- "Your calendar, conversational"
- 4 suggestion chips: "What's on my calendar today?", "What do I have tomorrow?", "Schedule a meeting tomorrow at 10am", "What's my week looking like?"

### PWA
- `manifest.json` with `display: "standalone"`, cream theme color
- Service worker via `vite-plugin-pwa` (precache app shell, network-first for API)
- iOS meta tags (`apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`)
- Icons at 192x192 and 512x512

---

## Wrangler configuration (`wrangler.toml`)

```toml
name = "cal-butler-api"
main = "src/index.ts"
compatibility_date = "2024-09-25"

[vars]
ALLOWED_ORIGIN = "https://cal-butler.pages.dev"

[[d1_databases]]
binding = "DB"
database_name = "cal-butler"
database_id = "<your-d1-database-id>"
```

Secrets (set via `wrangler secret put`):
```
ANTHROPIC_API_KEY
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
COOKIE_SECRET
```

---

## Environment variables summary

| Variable | Where | How to get it |
|---|---|---|
| `ANTHROPIC_API_KEY` | Worker secret | console.anthropic.com → API Keys |
| `GOOGLE_CLIENT_ID` | Worker secret | Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID (Web app) |
| `GOOGLE_CLIENT_SECRET` | Worker secret | Same as above |
| `COOKIE_SECRET` | Worker secret | `openssl rand -base64 32` |
| `ALLOWED_ORIGIN` | wrangler.toml var | Your Pages URL (e.g., `https://cal-butler.pages.dev`) |

---

## Google Cloud Console setup

1. Create a new project (or use existing)
2. Enable **Google Calendar API**
3. Configure **OAuth consent screen**:
   - User type: External
   - App name: Cal Butler
   - Scopes: `openid`, `email`, `profile`, `https://www.googleapis.com/auth/calendar`, `https://www.googleapis.com/auth/calendar.events`
4. Create **OAuth 2.0 Client ID**:
   - Application type: Web application
   - Authorized redirect URIs: `https://<your-worker-domain>/api/auth/callback` AND `http://localhost:8787/api/auth/callback` (for dev)
5. Copy Client ID and Client Secret

---

## Deployment steps

### 1. Worker

```bash
cd worker
npm install
# Create D1 database
wrangler d1 create cal-butler
# Update database_id in wrangler.toml
# Run migrations
wrangler d1 execute cal-butler --remote --file=src/schema.sql
# Set secrets
wrangler secret put ANTHROPIC_API_KEY
wrangler secret put GOOGLE_CLIENT_ID
wrangler secret put GOOGLE_CLIENT_SECRET
wrangler secret put COOKIE_SECRET
# Deploy
wrangler deploy
```

### 2. Frontend

```bash
cd frontend
npm install
npm run build
# Deploy to Pages
wrangler pages deploy dist --project-name=cal-butler
```

Or connect the repo to Cloudflare Pages dashboard for auto-deploy on push.

### 3. Custom domain

In Cloudflare dashboard:
- Pages → Custom domains → Add `cal.yourdomain.com`
- Worker → Custom domains → Add `api.cal.yourdomain.com` (or use Pages Functions to keep everything on one domain)

---

## Local development

```bash
# Terminal 1: Worker
cd worker
wrangler dev

# Terminal 2: Frontend
cd frontend
npm run dev
```

Frontend Vite config should proxy `/api` to the Worker dev server:
```typescript
// vite.config.ts
export default defineConfig({
  server: {
    proxy: {
      '/api': 'http://localhost:8787'
    }
  }
});
```

---

## Security considerations

- Never expose `ANTHROPIC_API_KEY` or Google tokens to the frontend
- All API calls go through the Worker
- Session cookies: `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`
- CORS: Only allow `ALLOWED_ORIGIN`
- Rate limit the `/api/chat` endpoint (use Cloudflare's built-in rate limiting or a simple D1/KV counter)
- Validate session on every request
- Refresh tokens stored encrypted in D1 (use `COOKIE_SECRET` as encryption key)

---

## Start building

Build the complete project. Start with the Worker (auth + chat endpoint), then the frontend. Make sure `wrangler dev` runs without errors. Generate placeholder PWA icons. Include the full README with setup instructions.