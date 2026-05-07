import { useState, useRef } from "react";

interface Props {
  onSend: (message: string) => void;
  disabled: boolean;
}

export default function ChatInput({ onSend, disabled }: Props) {
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div
      className="shrink-0 px-[18px] pt-3.5 pb-6"
      style={{ background: "var(--cal-footer-bg)" }}
    >
      <div
        className="flex items-center gap-2.5 px-[18px] py-3.5 rounded-[18px] transition-all duration-300 max-w-2xl mx-auto"
        style={{
          background: "var(--cal-input-bg)",
          border: `1px solid ${focused ? "var(--cal-input-focus-border)" : "var(--cal-input-border)"}`,
          boxShadow: focused ? "var(--cal-input-focus-shadow)" : "none",
        }}
      >
        <textarea
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Ask about your calendar..."
          disabled={disabled}
          rows={1}
          className="flex-1 resize-none bg-transparent border-none outline-none text-[14.5px]"
          style={{
            color: "var(--cal-text)",
            fontFamily: "'DM Sans', sans-serif",
          }}
        />
        <button
          onClick={handleSubmit}
          disabled={disabled || !text.trim()}
          className="w-10 h-10 rounded-[14px] border-none cursor-pointer flex items-center justify-center transition-all duration-200 shrink-0 text-white disabled:opacity-30 disabled:cursor-not-allowed"
          style={{
            background: `linear-gradient(135deg, var(--cal-accent), var(--cal-accent))`,
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M22 2L11 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      <div
        className="text-center mt-2.5 text-[11px] font-medium"
        style={{ letterSpacing: "0.02em", color: "var(--cal-text-faint)" }}
      >
        Connected to Google Calendar
      </div>
    </div>
  );
}
