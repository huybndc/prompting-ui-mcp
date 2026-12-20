import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { groqJSON, groqModels } from "./groq";

const ok = (data: unknown) => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(data) } }] }), { status: 200 });
const status = (code: number) => new Response("{}", { status: code });
const usedKeys = (f: ReturnType<typeof vi.fn>) => f.mock.calls.map(([, init]) => (init as RequestInit & { headers: Record<string, string> }).headers.Authorization);

describe("groqJSON key failover", () => {
  beforeEach(() => {
    vi.stubEnv("GROQ_API_KEY", "primary");
    vi.stubEnv("GROQ_API_KEY_BACKUP", "backup");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each([400, 429, 503])("uses the backup key when the primary returns %i", async (code) => {
    const f = vi.fn().mockResolvedValueOnce(status(code)).mockResolvedValueOnce(ok({ a: 1 }));
    vi.stubGlobal("fetch", f);
    await expect(groqJSON([{ role: "user", content: "x" }])).resolves.toEqual({ data: { a: 1 }, provider: "groq-backup" });
    expect(usedKeys(f)).toEqual(["Bearer primary", "Bearer backup"]);
  });

  it("does not call the backup when the primary works", async () => {
    const f = vi.fn().mockResolvedValueOnce(ok({ a: 1 }));
    vi.stubGlobal("fetch", f);
    await expect(groqJSON([{ role: "user", content: "x" }])).resolves.toMatchObject({ provider: "groq" });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("throws when both keys fail so the caller can go offline", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(status(429)));
    await expect(groqJSON([{ role: "user", content: "x" }])).rejects.toThrow("Groq HTTP 429");
  });

  it("stops immediately without trying backup key when parent AbortSignal is aborted", async () => {
    const ac = new AbortController();
    ac.abort();
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    await expect(groqJSON([{ role: "user", content: "x" }], { signal: ac.signal })).rejects.toMatchObject({ name: "AbortError" });
    expect(f).not.toHaveBeenCalled();
  });

  it("supports options object with custom model and temperature", async () => {
    const f = vi.fn().mockResolvedValueOnce(ok({ ok: true }));
    vi.stubGlobal("fetch", f);
    await groqJSON([{ role: "user", content: "x" }], { temperature: 0.1, model: "custom-model" });
    const body = JSON.parse(f.mock.calls[0][1].body as string);
    expect(body.model).toBe("custom-model");
    expect(body.temperature).toBe(0.1);
  });
});

describe("groqModels", () => {
  beforeEach(() => {
    vi.stubEnv("GROQ_API_KEY", "primary");
    vi.stubEnv("GROQ_API_KEY_BACKUP", "backup");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("falls back to backup key when primary fails", async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(status(429))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [{ id: "model-1", active: true }, { id: "m2", active: false }] }), { status: 200 }));
    vi.stubGlobal("fetch", f);
    await expect(groqModels()).resolves.toEqual(["model-1"]);
    expect(usedKeys(f)).toEqual(["Bearer primary", "Bearer backup"]);
  });
});
