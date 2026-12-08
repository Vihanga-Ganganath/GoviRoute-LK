const base = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
export async function api(path, body) {
  let res;
  try {
    res = await fetch(
      base + path,
      body
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }
        : {},
    );
  } catch {
    throw Error("Cannot reach the GoviRoute API. Check the server connection.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data)
    throw Object.assign(
      Error(data?.error || "The API is unavailable. Please retry."),
      { status: res.status },
    );
  return data;
}
