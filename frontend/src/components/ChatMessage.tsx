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
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} mb-4`}>
      <div className={`max-w-[80%] ${isUser ? "" : "w-full max-w-[80%]"}`}>
        <div
          className={`rounded-2xl px-4 py-3 ${
            isUser
              ? "bg-gradient-to-br from-[#6B5CE7] to-[#8B7CF7] text-white"
              : "bg-white/65 dark:bg-gray-800/65 border border-gray-200/50 dark:border-gray-700/50 text-gray-800 dark:text-gray-200"
          }`}
        >
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
            {content}
          </p>
        </div>

        {events && events.length > 0 && (
          <div className="mt-2 space-y-2">
            {events.map((evt, i) => (
              <EventCard key={evt.id} event={evt} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
