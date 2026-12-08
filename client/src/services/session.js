export const sessionKey = "govi.auth.v1";
export const portalFor = {
  FARMER: "/farmer",
  QA_OFFICER: "/qa",
  AGENT: "/agent",
  EXPORTER: "/exporter",
  FOREIGN_BUYER: "/exporter",
};
export function storedSession() {
  try {
    const s = JSON.parse(localStorage.getItem(sessionKey));
    return s?.token && s.user?.id ? s : null;
  } catch {
    return null;
  }
}
export function saveSession(session) {
  if (session) localStorage.setItem(sessionKey, JSON.stringify(session));
  else localStorage.removeItem(sessionKey);
  window.dispatchEvent(new Event("govi-session"));
}
