import type { CalendarEvent } from "../lib/api";
import EventCard from "./EventCard";

interface Conflict {
  newEvent: CalendarEvent;
  conflictingEvents: CalendarEvent[];
  overlapMinutes?: number;
}

interface Props {
  conflict: Conflict;
}

export default function ConflictAlert({ conflict }: Props) {
  return (
    <div
      className="rounded-xl p-4"
      style={{
        background: "var(--cal-conflict-bg)",
        border: "1px solid var(--cal-conflict-border)",
      }}
    >
      <div className="flex items-center gap-2 mb-3">
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          style={{ color: "var(--cal-conflict-text)" }}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
          />
        </svg>
        <span className="text-sm font-semibold" style={{ color: "var(--cal-conflict-text)" }}>
          Schedule conflict detected
        </span>
      </div>

      <div className="space-y-2">
        <EventCard event={conflict.newEvent} index={0} />
        {conflict.conflictingEvents.map((evt, i) => (
          <div key={evt.id} className="relative">
            {conflict.overlapMinutes && (
              <span
                className="absolute -top-2 right-2 px-2 py-0.5 text-[10px] font-medium rounded-full z-10"
                style={{
                  background: "var(--cal-conflict-badge)",
                  color: "var(--cal-conflict-text)",
                }}
              >
                {conflict.overlapMinutes}min overlap
              </span>
            )}
            <EventCard event={evt} index={i + 1} />
          </div>
        ))}
      </div>
    </div>
  );
}
