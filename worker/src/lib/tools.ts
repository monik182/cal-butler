import {
  listEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
} from "./google-calendar";

export const TOOL_DEFINITIONS = [
  {
    name: "list_events",
    description:
      "List calendar events in a date range. Use for questions like 'what do I have today/tomorrow/this week'.",
    input_schema: {
      type: "object" as const,
      properties: {
        time_min: {
          type: "string",
          description: "Start of range, ISO 8601 datetime",
        },
        time_max: {
          type: "string",
          description: "End of range, ISO 8601 datetime",
        },
        max_results: {
          type: "number",
          description: "Max events to return, default 20",
        },
      },
      required: ["time_min", "time_max"],
    },
  },
  {
    name: "get_event",
    description: "Get details of a specific event by ID.",
    input_schema: {
      type: "object" as const,
      properties: {
        event_id: { type: "string", description: "The event ID" },
      },
      required: ["event_id"],
    },
  },
  {
    name: "create_event",
    description: "Create a new calendar event.",
    input_schema: {
      type: "object" as const,
      properties: {
        summary: { type: "string", description: "Event title" },
        start_datetime: {
          type: "string",
          description: "Start time ISO 8601",
        },
        end_datetime: { type: "string", description: "End time ISO 8601" },
        description: { type: "string" },
        location: { type: "string" },
        attendees: {
          type: "array",
          items: { type: "string" },
          description: "Email addresses",
        },
      },
      required: ["summary", "start_datetime", "end_datetime"],
    },
  },
  {
    name: "update_event",
    description:
      "Update an existing event. Only include fields that need to change.",
    input_schema: {
      type: "object" as const,
      properties: {
        event_id: { type: "string" },
        summary: { type: "string" },
        start_datetime: { type: "string" },
        end_datetime: { type: "string" },
        description: { type: "string" },
        location: { type: "string" },
      },
      required: ["event_id"],
    },
  },
  {
    name: "delete_event",
    description: "Delete a calendar event.",
    input_schema: {
      type: "object" as const,
      properties: {
        event_id: { type: "string" },
      },
      required: ["event_id"],
    },
  },
];

export async function executeTool(
  name: string,
  input: Record<string, unknown>,
  accessToken: string
): Promise<unknown> {
  switch (name) {
    case "list_events": {
      const events = await listEvents(
        accessToken,
        input.time_min as string,
        input.time_max as string,
        (input.max_results as number) ?? 20
      );
      const now = new Date().toISOString();
      return { current_time: now, events };
    }

    case "get_event":
      return getEvent(accessToken, input.event_id as string);

    case "create_event":
      return createEvent(accessToken, {
        summary: input.summary as string,
        start_datetime: input.start_datetime as string,
        end_datetime: input.end_datetime as string,
        description: input.description as string | undefined,
        location: input.location as string | undefined,
        attendees: input.attendees as string[] | undefined,
      });

    case "update_event":
      return updateEvent(accessToken, input.event_id as string, {
        summary: input.summary as string | undefined,
        start_datetime: input.start_datetime as string | undefined,
        end_datetime: input.end_datetime as string | undefined,
        description: input.description as string | undefined,
        location: input.location as string | undefined,
      });

    case "delete_event":
      await deleteEvent(accessToken, input.event_id as string);
      return { success: true };

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}
