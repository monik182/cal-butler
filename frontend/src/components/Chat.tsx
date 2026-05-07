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
    <div
      className="flex flex-col h-svh overflow-hidden relative"
      style={{ background: "var(--cal-bg-gradient)", color: "var(--cal-text)" }}
    >
      {/* Ambient glow */}
      <div
        className="absolute -top-[120px] -right-[120px] w-[350px] h-[350px] rounded-full pointer-events-none"
        style={{ background: `radial-gradient(circle, var(--cal-ambient-glow) 0%, transparent 70%)` }}
      />

      <Header user={user} onLogout={onLogout} />

      <div className="flex-1 overflow-y-auto px-4 py-6 cal-scroll">
        <div className="max-w-2xl mx-auto">
          {messages.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center h-[60vh]"
              style={{ animation: "cal-fade-up 0.5s ease-out" }}
            >
              <div
                className="w-[72px] h-[72px] rounded-3xl flex items-center justify-center mb-7"
                style={{
                  background: "var(--cal-accent-light)",
                  border: "1px solid var(--cal-accent-border)",
                }}
              >
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="4" width="18" height="17" rx="3" stroke="var(--cal-icon-stroke)" strokeWidth="2" />
                  <path d="M3 9h18" stroke="var(--cal-icon-stroke)" strokeWidth="2" />
                  <path d="M8 2v4M16 2v4" stroke="var(--cal-icon-stroke)" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="8" cy="14" r="1.2" fill="var(--cal-icon-stroke)" />
                  <circle cx="12" cy="14" r="1.2" fill="var(--cal-icon-stroke)" />
                  <circle cx="16" cy="14" r="1.2" fill="var(--cal-icon-stroke)" opacity="0.5" />
                </svg>
              </div>
              <h2
                className="text-[22px] font-bold mb-2"
                style={{ letterSpacing: "-0.03em", color: "var(--cal-text)" }}
              >
                Your calendar, conversational
              </h2>
              <p
                className="text-sm mb-8 max-w-[300px] text-center leading-relaxed"
                style={{ color: "var(--cal-text-muted)" }}
              >
                Ask, schedule, modify or cancel events by just talking naturally.
              </p>
              <div className="flex flex-wrap justify-center gap-2 max-w-[440px]">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="px-[18px] py-2.5 rounded-full text-[13.5px] font-medium whitespace-nowrap transition-all duration-200"
                    style={{
                      background: "var(--cal-accent-light)",
                      border: "1px solid var(--cal-accent-border)",
                      color: "var(--cal-chip-color)",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "var(--cal-accent-hover)";
                      e.currentTarget.style.borderColor = "var(--cal-accent)";
                      e.currentTarget.style.transform = "translateY(-1px)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "var(--cal-accent-light)";
                      e.currentTarget.style.borderColor = "var(--cal-accent-border)";
                      e.currentTarget.style.transform = "translateY(0)";
                    }}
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
              <div
                className="rounded-[18px] px-5 py-3.5"
                style={{
                  background: "var(--cal-assistant-bg)",
                  border: "1px solid var(--cal-assistant-border)",
                }}
              >
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="w-[7px] h-[7px] rounded-full"
                      style={{
                        background: "var(--cal-accent)",
                        animation: `cal-bounce 1.2s ease-in-out ${i * 0.15}s infinite`,
                      }}
                    />
                  ))}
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
