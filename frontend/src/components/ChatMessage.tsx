import type { CalendarEvent } from "../lib/api";
import EventCard from "./EventCard";

interface Props {
  role: "user" | "assistant";
  content: string;
  events?: CalendarEvent[];
}

export default function ChatMessage({ role, content, events }: Props) {
  const isUser = role === "user";

  return (
    <div
      className={`flex ${isUser ? "justify-end" : "justify-start"} mb-2`}
      style={{ animation: "cal-fade-up 0.35s ease-out" }}
    >
      <div className={`max-w-[82%] ${isUser ? "" : "w-full max-w-[92%]"}`}>
        {isUser ? (
          <div
            className="rounded-[18px] rounded-br-[6px] px-4 py-3 text-white"
            style={{
              background: "var(--cal-user-bubble)",
              boxShadow: "var(--cal-user-shadow)",
            }}
          >
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{content}</p>
          </div>
        ) : (
          <div
            className="rounded-[18px] rounded-bl-[6px] px-4 py-3"
            style={{
              background: "var(--cal-assistant-bg)",
              border: "1px solid var(--cal-assistant-border)",
              color: "var(--cal-assistant-text)",
            }}
          >
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{content}</p>
          </div>
        )}

        {events && events.length > 0 && (
          <div className="mt-2 space-y-1.5">
            <div className="flex items-center gap-2 mb-1 px-0.5">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="4" width="18" height="17" rx="3" stroke="var(--cal-icon-stroke)" strokeWidth="2" />
                <path d="M3 9h18" stroke="var(--cal-icon-stroke)" strokeWidth="2" />
                <path d="M8 2v4M16 2v4" stroke="var(--cal-icon-stroke)" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span
                className="text-[11.5px] font-semibold uppercase"
                style={{ letterSpacing: "0.06em", color: "var(--cal-text-muted)" }}
              >
                {events.length} event{events.length !== 1 ? "s" : ""}
              </span>
            </div>
            {events.map((evt, i) => (
              <EventCard key={evt.id} event={evt} index={i} />
            ))}
            <div
              className="text-[11px] text-center py-1 font-medium"
              style={{ color: "var(--cal-text-faint)" }}
            >
              Tap an event to open in Google Calendar
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
