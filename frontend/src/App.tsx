import { useState, useEffect } from "react";
import { fetchMe, captureSessionFromUrl, clearSession, type UserInfo } from "./lib/api";
import LoginScreen from "./components/LoginScreen";
import Chat from "./components/Chat";

function App() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    captureSessionFromUrl();
    fetchMe()
      .then(setUser)
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="min-h-svh flex items-center justify-center" style={{ background: "var(--cal-bg-gradient)" }}>
        <div className="animate-pulse" style={{ color: "var(--cal-text-muted)" }}>Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return <Chat user={user} onLogout={() => { clearSession(); setUser(null); }} />;
}

export default App;
