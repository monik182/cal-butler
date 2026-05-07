import { useState, useEffect } from "react";
import type { UserInfo } from "../lib/api";
import { logout } from "../lib/api";

interface Props {
  user: UserInfo;
  onLogout: () => void;
}

function getInitialDark(): boolean {
  const stored = localStorage.getItem("cal-butler-dark");
  if (stored !== null) return stored === "true";
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export default function Header({ user, onLogout }: Props) {
  const [dark, setDark] = useState(getInitialDark);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("cal-butler-dark", String(dark));
  }, [dark]);

  const handleLogout = async () => {
    await logout();
    onLogout();
  };

  return (
    <header
      className="flex items-center justify-between px-5 py-4 backdrop-blur-[20px] z-10 shrink-0"
      style={{
        background: "var(--cal-header-bg)",
        borderBottom: "1px solid var(--cal-header-border)",
      }}
    >
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-[14px] flex items-center justify-center"
          style={{
            background: "var(--cal-accent-light)",
            border: "1px solid var(--cal-accent-border)",
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="4" width="18" height="17" rx="3" stroke="var(--cal-icon-stroke)" strokeWidth="2" />
            <path d="M3 9h18" stroke="var(--cal-icon-stroke)" strokeWidth="2" />
            <path d="M8 2v4M16 2v4" stroke="var(--cal-icon-stroke)" strokeWidth="2" strokeLinecap="round" />
            <circle cx="8" cy="14" r="1.2" fill="var(--cal-icon-stroke)" />
            <circle cx="12" cy="14" r="1.2" fill="var(--cal-icon-stroke)" />
            <circle cx="16" cy="14" r="1.2" fill="var(--cal-icon-stroke)" opacity="0.5" />
          </svg>
        </div>
        <div>
          <h1
            className="text-base font-bold"
            style={{ letterSpacing: "-0.02em", color: "var(--cal-text)" }}
          >
            Cal Butler
          </h1>
          <div
            className="text-[11.5px] font-medium uppercase"
            style={{ letterSpacing: "0.03em", color: "var(--cal-text-secondary)" }}
          >
            Google Calendar
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => setDark(!dark)}
          className="p-[7px] rounded-[10px] cursor-pointer transition-all duration-200 flex items-center justify-center"
          style={{
            background: "var(--cal-btn-bg)",
            border: "1px solid var(--cal-btn-border)",
            color: "var(--cal-btn-color)",
          }}
          aria-label="Toggle dark mode"
        >
          {dark ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="5" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
            </svg>
          )}
        </button>

        {user.picture && (
          <img src={user.picture} alt="" className="w-7 h-7 rounded-full" />
        )}

        <button
          onClick={handleLogout}
          className="text-sm font-medium transition-colors cursor-pointer"
          style={{ color: "var(--cal-text-muted)" }}
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
