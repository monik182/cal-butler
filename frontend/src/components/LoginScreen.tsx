export default function LoginScreen() {
  return (
    <div
      className="min-h-svh flex flex-col items-center justify-center px-4"
      style={{ background: "var(--cal-bg-gradient)", color: "var(--cal-text)" }}
    >
      <div className="text-center mb-10">
        <div
          className="w-[72px] h-[72px] rounded-3xl flex items-center justify-center mx-auto mb-6"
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
        <h1
          className="text-3xl font-bold mb-2"
          style={{ letterSpacing: "-0.03em", color: "var(--cal-text)" }}
        >
          Cal Butler
        </h1>
        <p style={{ color: "var(--cal-text-muted)" }}>
          Your calendar, conversational
        </p>
      </div>

      <a
        href={`${import.meta.env.PROD ? "https://cal-butler-api.monik182.workers.dev" : ""}/api/auth/google`}
        className="inline-flex items-center gap-3 px-6 py-3 rounded-xl font-medium transition-all duration-200 hover:shadow-md"
        style={{
          background: "var(--cal-card-bg)",
          border: "1px solid var(--cal-card-border)",
          color: "var(--cal-text)",
        }}
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
        </svg>
        Sign in with Google
      </a>
    </div>
  );
}
