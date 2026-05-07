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

export async function fetchMe(): Promise<UserInfo | null> {
  const res = await fetch("/api/auth/me", { credentials: "include" });
  if (!res.ok) return null;
  return res.json();
}

export async function logout(): Promise<void> {
  await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "include",
  });
}

export async function sendMessage(
  messages: Array<{ role: "user" | "assistant"; content: string }>,
  timezone: string
): Promise<ChatResponse> {
  const res = await fetch("/api/chat", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, timezone }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error((err as { error?: string }).error || "Request failed");
  }

  return res.json();
}
