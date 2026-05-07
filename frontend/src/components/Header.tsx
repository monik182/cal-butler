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
    <header className="flex items-center justify-between px-4 py-3 border-b border-gray-200/50 dark:border-gray-800 bg-white/60 dark:bg-gray-900/60 backdrop-blur-sm">
      <div className="flex items-center gap-2">
        <span className="text-lg">📅</span>
        <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
          Cal Butler
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => setDark(!dark)}
          className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
          aria-label="Toggle dark mode"
        >
          {dark ? (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
            </svg>
          )}
        </button>

        {user.picture && (
          <img
            src={user.picture}
            alt=""
            className="w-7 h-7 rounded-full"
          />
        )}
        <button
          onClick={handleLogout}
          className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
