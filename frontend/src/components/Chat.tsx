import { useState, useRef, useEffect } from "react";
import type { UserInfo, CalendarEvent } from "../lib/api";
import { sendMessage } from "../lib/api";
import Header from "./Header";
import ChatInput from "./ChatInput";
import ChatMessage from "./ChatMessage";

interface Message {
  role: "user" | "assistant";
  content: string;
  events?: CalendarEvent[];
}

const SUGGESTIONS = [
  "What's on my calendar today?",
  "What do I have tomorrow?",
  "Schedule a meeting tomorrow at 10am",
  "What's my week looking like?",
];

interface Props {
  user: UserInfo;
  onLogout: () => void;
}

export default function Chat({ user, onLogout }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (text: string) => {
    const userMsg: Message = { role: "user", content: text };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setLoading(true);

    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const res = await sendMessage(updatedMessages, tz);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.text, events: res.events },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Sorry, something went wrong: ${err instanceof Error ? err.message : "Unknown error"}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-svh bg-[#F8F6F1] dark:bg-[#0d0b1a]">
      <Header user={user} onLogout={onLogout} />

      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-2xl mx-auto">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[60vh]">
              <div className="text-5xl mb-4">📅</div>
              <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-2">
                Your calendar, conversational
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mb-8 text-sm">
                Ask me anything about your schedule
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="px-4 py-2 rounded-full text-sm bg-white/65 dark:bg-gray-800/65 border border-gray-200/50 dark:border-gray-700/50 text-gray-600 dark:text-gray-300 hover:border-[#6B5CE7]/50 hover:text-[#6B5CE7] transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, i) => (
              <ChatMessage key={i} role={msg.role} content={msg.content} events={msg.events} />
            ))
          )}

          {loading && (
            <div className="flex justify-start mb-4">
              <div className="bg-white/65 dark:bg-gray-800/65 border border-gray-200/50 dark:border-gray-700/50 rounded-2xl px-4 py-3">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0.15s]" />
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0.3s]" />
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      <ChatInput onSend={send} disabled={loading} />
    </div>
  );
}
