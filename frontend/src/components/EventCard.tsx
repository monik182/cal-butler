import type { CalendarEvent } from "../lib/api";

const COLORS = [
  "bg-[#6B5CE7]",
  "bg-[#E75C8D]",
  "bg-[#5CE7A0]",
  "bg-[#E7A85C]",
  "bg-[#5CA8E7]",
  "bg-[#C45CE7]",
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

  return `${fmt(start)}${end ? ` - ${fmt(end)}` : ""}`;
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
  const color = COLORS[index % COLORS.length];

  return (
    <a
      href={event.htmlLink}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-stretch rounded-xl bg-white/65 dark:bg-gray-800/65 border border-gray-200/50 dark:border-gray-700/50 overflow-hidden hover:shadow-md transition-shadow group"
    >
      <div className={`w-1.5 shrink-0 ${color}`} />

      <div className="flex-1 px-4 py-3 min-w-0">
        <p className="font-medium text-gray-900 dark:text-white text-sm truncate">
          {event.summary}
        </p>
        <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 dark:text-gray-400">
          <span>{formatDate(event)}</span>
          <span className="flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {formatTime(event)}
          </span>
        </div>
        {event.location && (
          <div className="flex items-center gap-1 mt-1 text-xs text-gray-500 dark:text-gray-400">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
            </svg>
            <span className="truncate">{event.location}</span>
          </div>
        )}
      </div>

      <div className="flex items-center pr-3 text-gray-300 dark:text-gray-600 group-hover:text-[#6B5CE7] transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
        </svg>
      </div>
    </a>
  );
}
