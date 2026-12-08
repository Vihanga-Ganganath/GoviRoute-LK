import { useEffect, useState } from "react";
import { api } from "../services/http";
import { storedSession, saveSession, sessionKey } from "../services/session";
import { AuthContext } from "./useAuth";
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null),
    [checking, setChecking] = useState(() => Boolean(storedSession())),
    [error, setError] = useState(""),
    [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true,
      revision = 0;
    async function restore() {
      const n = ++revision,
        s = storedSession();
      setError("");
      setUser(null);
      setChecking(Boolean(s));
      if (!s) return;
      try {
        const result = await api("/auth/me");
        if (active && n === revision && storedSession()?.token === s.token)
          setUser(result.user);
      } catch (e) {
        if (active && n === revision && e.status !== 401) setError(e.message);
      } finally {
        if (active && n === revision) setChecking(false);
      }
    }
    function changed(e) {
      if (e.type !== "storage" || e.key === sessionKey || e.key === null)
        restore();
    }
    restore();
    window.addEventListener("storage", changed);
    window.addEventListener("govi-session", changed);
    return () => {
      active = false;
      window.removeEventListener("storage", changed);
      window.removeEventListener("govi-session", changed);
    };
  }, [attempt]);
  async function login(email, password) {
    const session = await api("/auth/login", { email, password });
    saveSession(session);
    return session.user;
  }
  return (
    <AuthContext.Provider
      value={{
        user,
        checking,
        error,
        login,
        logout: () => saveSession(null),
        retry: () => retry((n) => n + 1),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
