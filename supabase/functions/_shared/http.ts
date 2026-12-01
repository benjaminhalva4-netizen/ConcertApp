export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

export const ok = <T>(data: T) => json({ ok: true, data });
export const fail = (code: string, message: string, status = 200) => json({ ok: false, error: { code, message } }, status);

/** fetch with a timeout; throws on non-2xx so callers can map it to a provider error. */
export async function getJson(url: string, init: RequestInit = {}, timeoutMs = 9000): Promise<any> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs), headers: { Accept: "application/json", ...(init.headers ?? {}) } });
  if (res.status === 429) throw new Error("rate_limited");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
