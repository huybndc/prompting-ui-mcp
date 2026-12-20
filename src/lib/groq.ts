import "server-only";
import { shouldRetryAsKorean } from "./lang";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-120b";
const TIMEOUT_MS = 12_000;
const WHISPER_URL = "https://api.groq.com/openai/v1/audio/transcriptions";
const WHISPER_MODEL = "whisper-large-v3-turbo";
const WHISPER_TIMEOUT_MS = 30_000;
const MODELS_URL = "https://api.groq.com/openai/v1/models";
const MODELS_TIMEOUT_MS = 8_000;

export type ContentPart = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string | ContentPart[];
}

export type GroqProvider = "groq" | "groq-backup";

export interface GroqResult<T> {
  data: T;
  provider: GroqProvider;
}

export interface GroqJSONOptions {
  temperature?: number;
  model?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
}

class RetryableError extends Error {}

function isRetryableStatus(status: number): boolean {
  return status === 400 || status === 401 || status === 403 || status === 429 || status >= 500;
}

function configuredKeys(): { key: string; provider: GroqProvider }[] {
  const candidates: { key: string | undefined; provider: GroqProvider }[] = [
    { key: process.env.GROQ_API_KEY, provider: "groq" },
    { key: process.env.GROQ_API_KEY_BACKUP, provider: "groq-backup" },
  ];
  return candidates.filter((c): c is { key: string; provider: GroqProvider } => Boolean(c.key));
}

function createAbortError(): Error {
  const err = new Error("Aborted");
  err.name = "AbortError";
  return err;
}

/** Runs an operation with primary → backup key failover. Stops immediately on caller abort. */
async function withKeyFailover<T>(
  operation: (key: string, provider: GroqProvider, signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
  parentSignal?: AbortSignal,
): Promise<GroqResult<T>> {
  if (parentSignal?.aborted) throw createAbortError();
  const keys = configuredKeys();
  if (!keys.length) throw new Error("No Groq API key configured");

  let lastError: unknown = new Error("No Groq API key configured");
  for (const { key, provider } of keys) {
    if (parentSignal?.aborted) throw createAbortError();
    const controller = new AbortController();
    const onParentAbort = () => controller.abort();
    parentSignal?.addEventListener("abort", onParentAbort, { once: true });
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const data = await operation(key, provider, controller.signal);
      return { data, provider };
    } catch (err) {
      if (parentSignal?.aborted) throw createAbortError();
      if (err instanceof Error && err.name === "AbortError") {
        lastError = new RetryableError("Groq timeout");
        continue;
      }
      if (err instanceof TypeError) {
        lastError = new RetryableError("Network error");
        continue;
      }
      lastError = err;
      if (err instanceof RetryableError || err instanceof SyntaxError) continue;
      throw err;
    } finally {
      clearTimeout(timer);
      parentSignal?.removeEventListener("abort", onParentAbort);
    }
  }
  throw lastError;
}

async function callChatOnce(
  apiKey: string,
  messages: ChatMessage[],
  temperature: number,
  model: string,
  signal: AbortSignal,
): Promise<string> {
  const res = await fetch(GROQ_URL, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      response_format: { type: "json_object" },
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    // Never echo response bodies — they could include key fragments.
    const msg = `Groq HTTP ${res.status}`;
    if (isRetryableStatus(res.status)) throw new RetryableError(msg);
    throw new Error(msg);
  }
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = json.choices?.[0]?.message?.content;
  if (!content) throw new RetryableError("Groq returned empty content");
  return content;
}

/**
 * Calls Groq with GROQ_API_KEY, failing over to GROQ_API_KEY_BACKUP on 400/401/403/429/5xx,
 * timeout, network failure, or malformed JSON. Throws if both are unavailable so callers can fall back offline.
 */
export async function groqJSON<T>(
  messages: ChatMessage[],
  temperatureOrOptions: number | GroqJSONOptions = 0.3,
  modelArg?: string,
): Promise<GroqResult<T>> {
  const opts: GroqJSONOptions =
    typeof temperatureOrOptions === "number"
      ? { temperature: temperatureOrOptions, model: modelArg }
      : temperatureOrOptions;
  const temperature = opts.temperature ?? 0.3;
  const model = opts.model || process.env.GROQ_MODEL || DEFAULT_MODEL;
  const timeoutMs = opts.timeoutMs ?? TIMEOUT_MS;

  return withKeyFailover<T>(
    async (key, _provider, signal) => {
      const content = await callChatOnce(key, messages, temperature, model, signal);
      return JSON.parse(content) as T;
    },
    timeoutMs,
    opts.signal,
  );
}

/** Whisper transcription with the same primary → backup key failover. Language is auto-detected (vi/en/ko). */
export async function groqTranscribe(audio: Blob, filename: string, signal?: AbortSignal): Promise<GroqResult<string>> {
  return withKeyFailover<string>(
    async (key, _provider, reqSignal) => {
      const call = (language?: string) => {
        const form = new FormData();
        form.append("file", audio, filename);
        form.append("model", WHISPER_MODEL);
        form.append("response_format", "verbose_json");
        form.append("temperature", "0");
        if (language) form.append("language", language);
        return fetch(WHISPER_URL, {
          method: "POST",
          signal: reqSignal,
          headers: { Authorization: `Bearer ${key}` },
          body: form,
          cache: "no-store",
        });
      };
      const res = await call();
      if (!res.ok) {
        const msg = `Groq HTTP ${res.status}`;
        if (isRetryableStatus(res.status)) throw new RetryableError(msg);
        throw new Error(msg);
      }
      const json = (await res.json()) as { text?: string; language?: string };
      const text = (json.text ?? "").trim();
      if (shouldRetryAsKorean(json.language, text)) {
        try {
          const again = await call("ko");
          if (again.ok) {
            const retry = ((await again.json()) as { text?: string }).text?.trim();
            if (retry) return retry;
          }
        } catch {
          /* keep the first result */
        }
      }
      return text;
    },
    WHISPER_TIMEOUT_MS,
    signal,
  );
}

/** Model ids the first working key can use (empty if none answers). Never returns key data. */
export async function groqModels(signal?: AbortSignal): Promise<string[]> {
  try {
    const { data } = await withKeyFailover<string[]>(
      async (key, _provider, reqSignal) => {
        const res = await fetch(MODELS_URL, {
          headers: { Authorization: `Bearer ${key}` },
          cache: "no-store",
          signal: reqSignal,
        });
        if (!res.ok) throw new RetryableError(`Groq HTTP ${res.status}`);
        const json = (await res.json()) as { data?: { id?: unknown; active?: unknown }[] };
        return (json.data ?? []).filter((m) => m.active !== false && typeof m.id === "string").map((m) => m.id as string);
      },
      MODELS_TIMEOUT_MS,
      signal,
    );
    return data;
  } catch {
    return [];
  }
}
