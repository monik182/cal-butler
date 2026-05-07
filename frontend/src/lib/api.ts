export interface UserInfo {
  id: string;
  email: string;
  name: string | null;
  picture: string | null;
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

export interface ChatResponse {
  text: string;
  events: CalendarEvent[];
  conflicts: null;
  error?: string;
}

const API_BASE = import.meta.env.PROD
  ? "https://cal-butler-api.monik182.workers.dev"
  : "";

const SESSION_KEY = "cal_butler_session";

export function captureSessionFromUrl(): void {
  const params = new URLSearchParams(window.location.search);
  const session = params.get("session");
  if (session) {
    localStorage.setItem(SESSION_KEY, session);
    // Clean URL
    window.history.replaceState({}, "", window.location.pathname);
  }
}

export function getSession(): string | null {
  return localStorage.getItem(SESSION_KEY);
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

function authHeaders(): Record<string, string> {
  const session = getSession();
  return session ? { Authorization: `Bearer ${session}` } : {};
}

export async function fetchMe(): Promise<UserInfo | null> {
  const res = await fetch(`${API_BASE}/api/auth/me`, {
    credentials: "include",
    headers: authHeaders(),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function logout(): Promise<void> {
  await fetch(`${API_BASE}/api/auth/logout`, {
    method: "POST",
    credentials: "include",
    headers: authHeaders(),
  });
  clearSession();
}

export async function sendMessage(
  messages: Array<{ role: "user" | "assistant"; content: string }>,
  timezone: string
): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/api/chat`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify({ messages, timezone }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error((err as { error?: string }).error || "Request failed");
  }

  return res.json();
}
