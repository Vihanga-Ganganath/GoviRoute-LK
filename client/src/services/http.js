import { storedSession, saveSession } from "./session";
const base = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
export async function api(path, body, method = body ? "POST" : "GET") {
  const token = path === "/auth/login" ? null : storedSession()?.token;
  const headers = {};
  if (token) headers.Authorization = "Bearer " + token;
  if (body) headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch(base + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw Error("Cannot reach the GoviRoute API. Check the server connection.");
  }
  const data = await res.json().catch(() => null);
  if (res.status === 401 && token && storedSession()?.token === token)
    saveSession(null);
  if (!res.ok || !data)
    throw Object.assign(
      Error(data?.error || "The API is unavailable. Please retry."),
      { status: res.status },
    );
  return data;
}
