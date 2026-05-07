import { useState } from "react";
import type { CalendarEvent } from "../lib/api";

const GRADIENT_COLORS = [
  "linear-gradient(135deg, #6B5CE7, #5A4BD6)",
  "linear-gradient(135deg, #4facfe, #3b82d6)",
  "linear-gradient(135deg, #43e97b, #38c866)",
  "linear-gradient(135deg, #fa709a, #d6608a)",
  "linear-gradient(135deg, #f7971e, #d68a1a)",
  "linear-gradient(135deg, #a18cd1, #8b7ab8)",
];

function formatTime(event: CalendarEvent): string {
  const start = event.start.dateTime || event.start.date;
  const end = event.end.dateTime || event.end.date;
  if (!start) return "";

  if (event.start.date && !event.start.dateTime) return "All day";

  const fmt = (iso: string) =>
    new Date(iso).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });

  return `${fmt(start)}${end ? ` – ${fmt(end)}` : ""}`;
}

function formatDate(event: CalendarEvent): string {
  const start = event.start.dateTime || event.start.date;
  if (!start) return "";
  return new Date(start).toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

interface Props {
  event: CalendarEvent;
  index: number;
}

export default function EventCard({ event, index }: Props) {
  const [hovered, setHovered] = useState(false);
  const gradient = GRADIENT_COLORS[index % GRADIENT_COLORS.length];

  return (
    <a
      href={event.htmlLink}
      target="_blank"
      rel="noopener noreferrer"
      className="block no-underline"
      style={{
        color: "inherit",
        animation: `cal-fade-up 0.35s ease-out ${index * 0.05}s both`,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        className="flex items-start gap-3.5 rounded-2xl px-4 py-3.5 transition-all duration-200 cursor-pointer"
        style={{
          background: hovered ? "var(--cal-card-hover-bg)" : "var(--cal-card-bg)",
          border: `1px solid ${hovered ? "var(--cal-card-hover-border)" : "var(--cal-card-border)"}`,
          transform: hovered ? "translateY(-1px)" : "translateY(0)",
          boxShadow: hovered ? "0 4px 20px rgba(0,0,0,0.08)" : "none",
        }}
      >
        <div
          className="w-1 self-stretch rounded shrink-0"
          style={{ background: gradient }}
        />
        <div className="flex-1 min-w-0">
          <p
            className="text-[14.5px] font-semibold truncate mb-1.5"
            style={{ color: "var(--cal-text)", letterSpacing: "-0.01em", lineHeight: 1.3 }}
          >
            {event.summary}
          </p>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-[12.5px]" style={{ color: "var(--cal-text-secondary)" }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--cal-meta-stroke)" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
              </svg>
              <span>{formatDate(event)} · {formatTime(event)}</span>
            </div>
            {event.location && (
              <div className="flex items-center gap-1.5 text-[12.5px]" style={{ color: "var(--cal-text-muted)" }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--cal-meta-stroke)" strokeWidth="2" strokeLinecap="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" />
                </svg>
                <span className="truncate">{event.location}</span>
              </div>
            )}
          </div>
        </div>
        <div className="shrink-0 self-center" style={{ color: "var(--cal-text-faint)" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
          </svg>
        </div>
      </div>
    </a>
  );
}
