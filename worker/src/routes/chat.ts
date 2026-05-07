import { Hono } from "hono";
import type { Env } from "../lib/types";
import { getUserFromSession } from "../lib/session";
import { refreshAccessToken } from "../lib/google-calendar";
import { handleChat } from "../lib/claude";

const chat = new Hono<{ Bindings: Env }>();

// Simple in-memory rate limiting (per-isolate, resets on cold start)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 20; // requests per window
const RATE_WINDOW = 60_000; // 1 minute

chat.post("/", async (c) => {
  const user = await getUserFromSession(c.env.DB, c.req.header("Cookie"), c.req.header("Authorization"));
  if (!user) {
    return c.json({ error: "Not authenticated" }, 401);
  }

  // Rate limit check
  const now = Date.now();
  const entry = rateLimitMap.get(user.id);
  if (entry && now < entry.resetAt) {
    if (entry.count >= RATE_LIMIT) {
      return c.json({ error: "Too many requests. Please wait a moment." }, 429);
    }
    entry.count++;
  } else {
    rateLimitMap.set(user.id, { count: 1, resetAt: now + RATE_WINDOW });
  }

  const body = await c.req.json<{
    messages: Array<{ role: "user" | "assistant"; content: string }>;
    timezone: string;
  }>();

  if (!body.messages?.length || !body.timezone) {
    return c.json({ error: "messages and timezone are required" }, 400);
  }

  const accessToken = await refreshAccessToken(c.env.DB, user, c.env);

  const result = await handleChat(
    body.messages,
    body.timezone,
    accessToken,
    c.env.ANTHROPIC_API_KEY
  );

  return c.json(result);
});

export default chat;
