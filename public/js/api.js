const API = "/api";

async function api(url, options = {}) {
  const isJson = options.body && !(options.body instanceof FormData);
  const res = await fetch(API + url, {
    credentials: "same-origin",
    ...options,
    headers: { ...(isJson ? { "Content-Type": "application/json" } : {}), ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

const send = (url, method, body) => api(url, { method, body: JSON.stringify(body) });
