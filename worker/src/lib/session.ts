import type { Env, User } from "./types";

const SESSION_COOKIE = "cal_butler_session";
const SESSION_TTL = 30 * 24 * 60 * 60; // 30 days in seconds

export function generateId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function createSession(
  db: D1Database,
  userId: string
): Promise<string> {
  const sessionId = generateId();
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL;

  await db
    .prepare(
      "INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)"
    )
    .bind(sessionId, userId, expiresAt)
    .run();

  return sessionId;
}

export function setSessionCookie(sessionId: string, isSecure: boolean): string {
  const parts = [
    `${SESSION_COOKIE}=${sessionId}`,
    "Path=/",
    "HttpOnly",
    `SameSite=${isSecure ? "None" : "Lax"}`,
    `Max-Age=${SESSION_TTL}`,
  ];
  if (isSecure) parts.push("Secure");
  return parts.join("; ");
}

export function clearSessionCookie(isSecure: boolean): string {
  const parts = [
    `${SESSION_COOKIE}=`,
    "Path=/",
    "HttpOnly",
    `SameSite=${isSecure ? "None" : "Lax"}`,
    "Max-Age=0",
  ];
  if (isSecure) parts.push("Secure");
  return parts.join("; ");
}

export function getSessionIdFromCookie(
  cookieHeader: string | undefined
): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  return match ? match.split("=")[1] : null;
}

export function getSessionIdFromAuth(
  authHeader: string | undefined
): string | null {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/);
  return match ? match[1] : null;
}

export async function getUserFromSession(
  db: D1Database,
  cookieHeader: string | undefined,
  authHeader?: string | undefined
): Promise<User | null> {
  const sessionId =
    getSessionIdFromAuth(authHeader) || getSessionIdFromCookie(cookieHeader);
  if (!sessionId) return null;

  const now = Math.floor(Date.now() / 1000);
  const row = await db
    .prepare(
      `SELECT u.* FROM users u
       JOIN sessions s ON s.user_id = u.id
       WHERE s.id = ? AND s.expires_at > ?`
    )
    .bind(sessionId, now)
    .first<User>();

  return row ?? null;
}

export async function deleteSession(
  db: D1Database,
  cookieHeader: string | undefined
): Promise<void> {
  const sessionId = getSessionIdFromCookie(cookieHeader);
  if (!sessionId) return;
  await db.prepare("DELETE FROM sessions WHERE id = ?").bind(sessionId).run();
}
