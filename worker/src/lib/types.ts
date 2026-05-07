export interface Env {
  DB: D1Database;
  ANTHROPIC_API_KEY: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  COOKIE_SECRET: string;
  ALLOWED_ORIGIN: string;
  ALLOWED_EMAILS: string;
}

export interface User {
  id: string;
  email: string;
  name: string | null;
  picture: string | null;
  access_token: string;
  refresh_token: string | null;
  token_expires_at: number;
  created_at: number;
  updated_at: number;
}

export interface Session {
  id: string;
  user_id: string;
  expires_at: number;
  created_at: number;
}

export interface ChatRequest {
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  timezone: string;
}

export interface CalendarEvent {
  id: string;
  summary: string;
  start: { dateTime?: string; date?: string; timeZone?: string };
  end: { dateTime?: string; date?: string; timeZone?: string };
  description?: string;
  location?: string;
  htmlLink: string;
  attendees?: Array<{ email: string; responseStatus?: string }>;
}
