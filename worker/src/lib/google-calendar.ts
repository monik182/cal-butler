import type { Env, User, CalendarEvent } from "./types";

const TOKEN_URL = "https://oauth2.googleapis.com/token";

export async function refreshAccessToken(
  db: D1Database,
  user: User,
  env: Env
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);

  // Return existing token if still valid (with 60s buffer)
  if (user.token_expires_at > now + 60) {
    return user.access_token;
  }

  if (!user.refresh_token) {
    throw new Error("No refresh token available");
  }

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: user.refresh_token,
      grant_type: "refresh_token",
    }),
  });

  if (!res.ok) {
    throw new Error(`Token refresh failed: ${res.status}`);
  }

  const data = (await res.json()) as {
    access_token: string;
    expires_in: number;
  };

  const expiresAt = now + data.expires_in;

  await db
    .prepare(
      "UPDATE users SET access_token = ?, token_expires_at = ?, updated_at = unixepoch() WHERE id = ?"
    )
    .bind(data.access_token, expiresAt, user.id)
    .run();

  user.access_token = data.access_token;
  user.token_expires_at = expiresAt;

  return data.access_token;
}

async function calendarFetch(
  accessToken: string,
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3${path}`,
    {
      ...options,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        ...options.headers,
      },
    }
  );
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Google Calendar API error ${res.status}: ${body}`);
  }
  return res;
}

export async function listEvents(
  accessToken: string,
  timeMin: string,
  timeMax: string,
  maxResults = 20
): Promise<CalendarEvent[]> {
  const params = new URLSearchParams({
    timeMin,
    timeMax,
    maxResults: String(maxResults),
    singleEvents: "true",
    orderBy: "startTime",
  });

  const res = await calendarFetch(
    accessToken,
    `/calendars/primary/events?${params}`
  );
  const data = (await res.json()) as { items?: CalendarEvent[] };
  return data.items ?? [];
}

export async function getEvent(
  accessToken: string,
  eventId: string
): Promise<CalendarEvent> {
  const res = await calendarFetch(
    accessToken,
    `/calendars/primary/events/${encodeURIComponent(eventId)}`
  );
  return (await res.json()) as CalendarEvent;
}

export async function createEvent(
  accessToken: string,
  event: {
    summary: string;
    start_datetime: string;
    end_datetime: string;
    description?: string;
    location?: string;
    attendees?: string[];
  }
): Promise<CalendarEvent> {
  const body: Record<string, unknown> = {
    summary: event.summary,
    start: { dateTime: event.start_datetime },
    end: { dateTime: event.end_datetime },
  };
  if (event.description) body.description = event.description;
  if (event.location) body.location = event.location;
  if (event.attendees) {
    body.attendees = event.attendees.map((email) => ({ email }));
  }

  const res = await calendarFetch(accessToken, "/calendars/primary/events", {
    method: "POST",
    body: JSON.stringify(body),
  });
  return (await res.json()) as CalendarEvent;
}

export async function updateEvent(
  accessToken: string,
  eventId: string,
  updates: {
    summary?: string;
    start_datetime?: string;
    end_datetime?: string;
    description?: string;
    location?: string;
  }
): Promise<CalendarEvent> {
  const body: Record<string, unknown> = {};
  if (updates.summary) body.summary = updates.summary;
  if (updates.start_datetime) body.start = { dateTime: updates.start_datetime };
  if (updates.end_datetime) body.end = { dateTime: updates.end_datetime };
  if (updates.description) body.description = updates.description;
  if (updates.location) body.location = updates.location;

  const res = await calendarFetch(
    accessToken,
    `/calendars/primary/events/${encodeURIComponent(eventId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    }
  );
  return (await res.json()) as CalendarEvent;
}

export async function deleteEvent(
  accessToken: string,
  eventId: string
): Promise<void> {
  await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
}
