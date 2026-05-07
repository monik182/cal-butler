import { Hono } from "hono";
import type { Env } from "../lib/types";
import {
  generateId,
  createSession,
  setSessionCookie,
  clearSessionCookie,
  getUserFromSession,
  deleteSession,
} from "../lib/session";

const auth = new Hono<{ Bindings: Env }>();

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo";
const SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/calendar.events",
].join(" ");

function getRedirectUri(req: Request): string {
  const url = new URL(req.url);
  return `${url.origin}/api/auth/callback`;
}

auth.get("/google", async (c) => {
  const state = generateId();

  // Determine which frontend initiated the request
  const origin = c.req.header("Referer")
    ? new URL(c.req.header("Referer")!).origin
    : c.env.ALLOWED_ORIGIN.split(",")[0];

  // Store state + origin in D1 (expires in 10 minutes)
  const expiresAt = Math.floor(Date.now() / 1000) + 600;
  await c.env.DB.prepare(
    "INSERT INTO oauth_states (state, expires_at, redirect_origin) VALUES (?, ?, ?)"
  )
    .bind(state, expiresAt, origin)
    .run();

  const params = new URLSearchParams({
    client_id: c.env.GOOGLE_CLIENT_ID,
    redirect_uri: getRedirectUri(c.req.raw),
    response_type: "code",
    scope: SCOPES,
    access_type: "offline",
    prompt: "consent",
    state,
  });

  return Response.redirect(`${GOOGLE_AUTH_URL}?${params}`, 302);
});

auth.get("/callback", async (c) => {
  const url = new URL(c.req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (!code || !state) {
    return c.text("Missing code or state", 400);
  }

  // Verify state from D1
  const now = Math.floor(Date.now() / 1000);
  const row = await c.env.DB.prepare(
    "DELETE FROM oauth_states WHERE state = ? AND expires_at > ? RETURNING state, redirect_origin"
  )
    .bind(state, now)
    .first<{ state: string; redirect_origin: string }>();

  if (!row) {
    return c.text("Invalid or expired OAuth state", 400);
  }

  // Exchange code for tokens
  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: c.env.GOOGLE_CLIENT_ID,
      client_secret: c.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: getRedirectUri(c.req.raw),
      grant_type: "authorization_code",
    }),
  });

  if (!tokenRes.ok) {
    const err = await tokenRes.text();
    return c.text(`Token exchange failed: ${err}`, 500);
  }

  const tokens = (await tokenRes.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
  };

  // Fetch user info
  const userRes = await fetch(GOOGLE_USERINFO_URL, {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });

  if (!userRes.ok) {
    return c.text("Failed to fetch user info", 500);
  }

  const userInfo = (await userRes.json()) as {
    id: string;
    email: string;
    name?: string;
    picture?: string;
  };

  // Only allow specific users
  const allowedEmails = (c.env.ALLOWED_EMAILS || "").split(",").map((e: string) => e.trim());
  if (allowedEmails.length > 0 && allowedEmails[0] !== "" && !allowedEmails.includes(userInfo.email)) {
    return c.text("Access denied. Your account is not authorized.", 403);
  }

  const expiresAt = now + tokens.expires_in;

  // Upsert user
  await c.env.DB.prepare(
    `INSERT INTO users (id, email, name, picture, access_token, refresh_token, token_expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       email = excluded.email,
       name = excluded.name,
       picture = excluded.picture,
       access_token = excluded.access_token,
       refresh_token = COALESCE(excluded.refresh_token, users.refresh_token),
       token_expires_at = excluded.token_expires_at,
       updated_at = unixepoch()`
  )
    .bind(
      userInfo.id,
      userInfo.email,
      userInfo.name ?? null,
      userInfo.picture ?? null,
      tokens.access_token,
      tokens.refresh_token ?? null,
      expiresAt
    )
    .run();

  // Create session
  const sessionId = await createSession(c.env.DB, userInfo.id);
  const isSecure = new URL(c.req.url).protocol === "https:";

  const frontendUrl = new URL(row.redirect_origin);
  frontendUrl.searchParams.set("session", sessionId);

  return new Response(null, {
    status: 302,
    headers: {
      Location: frontendUrl.toString(),
      "Set-Cookie": setSessionCookie(sessionId, isSecure),
    },
  });
});

auth.get("/me", async (c) => {
  const user = await getUserFromSession(
    c.env.DB,
    c.req.header("Cookie"),
    c.req.header("Authorization")
  );

  if (!user) {
    return c.json({ error: "Not authenticated" }, 401);
  }

  return c.json({
    id: user.id,
    email: user.email,
    name: user.name,
    picture: user.picture,
  });
});

auth.post("/logout", async (c) => {
  await deleteSession(c.env.DB, c.req.header("Cookie"));
  const isSecure = new URL(c.req.url).protocol === "https:";

  return c.json({ ok: true }, 200, {
    "Set-Cookie": clearSessionCookie(isSecure),
  });
});

export default auth;
