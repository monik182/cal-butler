import type { Env, CalendarEvent } from "./types";
import { TOOL_DEFINITIONS, executeTool } from "./tools";

interface ContentBlock {
  type: string;
  text?: string;
  id?: string;
  name?: string;
  input?: Record<string, unknown>;
}

interface Message {
  role: "user" | "assistant";
  content: string | ContentBlock[];
}

interface ClaudeResponse {
  content: ContentBlock[];
  stop_reason: string;
}

function buildSystemPrompt(timezone: string): string {
  const now = new Date().toLocaleString("en-US", {
    timeZone: timezone,
    dateStyle: "full",
    timeStyle: "long",
  });

  return `You are Cal Butler, a personal calendar assistant.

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
}

export interface ChatResult {
  text: string;
  events: CalendarEvent[];
  conflicts: null;
}

export async function handleChat(
  messages: Message[],
  timezone: string,
  accessToken: string,
  apiKey: string
): Promise<ChatResult> {
  const systemPrompt = buildSystemPrompt(timezone);
  const apiMessages = [...messages];
  const collectedEvents: CalendarEvent[] = [];

  // Tool use loop
  while (true) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 4096,
        system: systemPrompt,
        messages: apiMessages,
        tools: TOOL_DEFINITIONS,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Claude API error ${res.status}: ${err}`);
    }

    const response = (await res.json()) as ClaudeResponse;

    if (response.stop_reason === "tool_use") {
      const toolUseBlocks = response.content.filter(
        (b) => b.type === "tool_use"
      );

      apiMessages.push({ role: "assistant", content: response.content });

      const toolResults: Array<{
        type: "tool_result";
        tool_use_id: string;
        content: string;
      }> = [];

      for (const toolUse of toolUseBlocks) {
        const result = await executeTool(
          toolUse.name!,
          toolUse.input!,
          accessToken
        );

        // Collect events from list_events and create_event results
        if (toolUse.name === "list_events" && result && typeof result === 'object' && 'events' in result) {
          collectedEvents.push(...((result as { events: CalendarEvent[] }).events));
        } else if (
          toolUse.name === "create_event" ||
          toolUse.name === "update_event" ||
          toolUse.name === "get_event"
        ) {
          collectedEvents.push(result as CalendarEvent);
        }

        toolResults.push({
          type: "tool_result",
          tool_use_id: toolUse.id!,
          content: JSON.stringify(result),
        });
      }

      apiMessages.push({ role: "user", content: toolResults as any });
      continue;
    }

    // Extract text from final response
    const text = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");

    return { text, events: collectedEvents, conflicts: null };
  }
}
