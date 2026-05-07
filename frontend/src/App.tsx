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
      <div className="min-h-svh bg-[#F8F6F1] dark:bg-[#0d0b1a] flex items-center justify-center">
        <div className="text-gray-400 animate-pulse">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return <Chat user={user} onLogout={() => { clearSession(); setUser(null); }} />;
}

export default App;
