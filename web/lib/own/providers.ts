// Calls from this browser straight to the provider, with your key. Nothing goes through Bridge's server.
// Errors carry a kind only, never the key, the note or the provider's raw message. Nothing is logged.

export type Provider = "anthropic" | "google";
export type Photo = { mime: string; data: string };
export type ErrorKind = "key" | "credit" | "busy" | "network" | "cutoff" | "refused" | "format" | "other";

export class ProviderError extends Error {
  kind: ErrorKind;
  provider: Provider;
  constructor(kind: ErrorKind, provider: Provider) {
    super(kind);
    this.name = "ProviderError";
    this.kind = kind;
    this.provider = provider;
  }
}

// The models and output limits from the final eval run.
const CLAUDE = "https://api.anthropic.com/v1/";
const GEMINI = "https://generativelanguage.googleapis.com/v1beta/";
const claudeHeaders = (key: string) => ({ "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" });

function kindOf(status: number, body: string): ErrorKind {
  if (status === 401 || status === 403 || /API_KEY_INVALID|API key not valid/i.test(body)) return "key";
  if (/credit balance/i.test(body) || status === 402) return "credit";
  if (status === 429 || status >= 500) return "busy";
  return "other";
}

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const stop = () => {
      clearTimeout(t);
      reject(signal!.reason);
    };
    const t = setTimeout(() => {
      signal?.removeEventListener("abort", stop);
      resolve();
    }, ms);
    signal?.addEventListener("abort", stop, { once: true });
  });

/** A busy provider gets two more tries. A cancel always passes through as an abort. */
async function send(provider: Provider, url: string, init: RequestInit, tries = 3): Promise<unknown> {
  for (let i = 1; ; i++) {
    init.signal?.throwIfAborted();
    let res: Response;
    let text: string;
    try {
      res = await fetch(url, { ...init, credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" });
      text = await res.text();
    } catch {
      init.signal?.throwIfAborted();
      throw new ProviderError("network", provider);
    }
    if (res.ok) {
      try {
        return JSON.parse(text);
      } catch {
        throw new ProviderError("format", provider);
      }
    }
    const kind = kindOf(res.status, text);
    if (kind !== "busy" || i >= tries) throw new ProviderError(kind, provider);
    await wait(2000 * i, init.signal ?? undefined);
  }
}

/** A Gemini call that isn't a chat answer (the voice). */
export const post = (provider: "google", key: string, path: string, body: unknown, signal: AbortSignal) =>
  send(provider, `${GEMINI}${path}`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body), signal });

/** Lists models: proves the key works without running one. */
export async function checkKey(provider: Provider, key: string, signal?: AbortSignal) {
  if (provider === "anthropic") await send(provider, `${CLAUDE}models?limit=1`, { headers: claudeHeaders(key), signal }, 1);
  else await send(provider, `${GEMINI}models?pageSize=1`, { headers: { "x-goog-api-key": key }, signal }, 1);
}

export async function ask(provider: Provider, key: string, prompt: string, photos: Photo[] = [], signal?: AbortSignal): Promise<string> {
  const json = { "Content-Type": "application/json" };
  if (provider === "anthropic") {
    const content = [...photos.map((p) => ({ type: "image", source: { type: "base64", media_type: p.mime, data: p.data } })), { type: "text", text: prompt }];
    const r = (await send(provider, `${CLAUDE}messages`, {
      method: "POST",
      headers: { ...json, ...claudeHeaders(key) },
      body: JSON.stringify({ model: "claude-sonnet-5-5", max_tokens: 16000, messages: [{ role: "user", content }] }),
      signal,
    })) as { stop_reason?: string; content?: { type: string; text?: string }[] };
    if (r.stop_reason === "max_tokens") throw new ProviderError("cutoff", provider);
    if (r.stop_reason === "refusal") throw new ProviderError("refused", provider);
    return (r.content ?? []).map((b) => (b.type === "text" ? (b.text ?? "") : "")).join("");
  }
  const parts = [...photos.map((p) => ({ inlineData: { mimeType: p.mime, data: p.data } })), { text: prompt }];
  const r = (await send(provider, `${GEMINI}models/gemini-3.8-flash:generateContent`, {
    method: "POST",
    headers: { ...json, "x-goog-api-key": key },
    body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { maxOutputTokens: 32000 } }),
    signal,
  })) as { candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
  const c = r.candidates?.[0];
  if (c?.finishReason === "MAX_TOKENS") throw new ProviderError("cutoff", provider);
  if (!c || (c.finishReason && c.finishReason !== "STOP")) throw new ProviderError("refused", provider);
  return (c.content?.parts ?? []).map((p) => (p.thought ? "" : (p.text ?? ""))).join("");
}
