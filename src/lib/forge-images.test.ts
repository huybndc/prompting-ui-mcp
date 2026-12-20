import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_IMAGES, MAX_IMAGE_BYTES, describeImages, parseImages, pickVisionModel, resetVisionModelCache, saveImages } from "./forge-images";
import { assembleMarkdown, IMAGE_UNREAD, type ForgeSections } from "./forge";

const PNG = "data:image/png;base64," + Buffer.from("fake-png-bytes").toString("base64");

describe("parseImages", () => {
  it("keeps valid data URLs, given as strings or { dataUrl }", () => {
    expect(parseImages([PNG, { dataUrl: PNG }])).toHaveLength(2);
  });

  it("drops other types, svg, non-base64 and oversized images", () => {
    const big = "data:image/png;base64," + Buffer.alloc(MAX_IMAGE_BYTES + 1).toString("base64");
    expect(parseImages(["data:image/svg+xml;base64,PHN2Zz4=", "data:image/png,abc", "https://x/y.png", 7, big])).toEqual([]);
    expect(parseImages("nope")).toEqual([]);
  });

  it("caps the count", () => {
    expect(parseImages(Array(MAX_IMAGES + 2).fill(PNG))).toHaveLength(MAX_IMAGES);
  });
});

describe("saveImages", () => {
  let dir = "";
  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "forge-up-"));
    vi.stubEnv("FORGE_UPLOAD_DIR", dir);
  });
  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(dir, { recursive: true, force: true });
  });

  it("writes the bytes under a dated, content-hashed name", async () => {
    const [file] = await saveImages(parseImages([PNG]), new Date("2026-11-28T10:00:00Z"));
    expect(path.dirname(file)).toBe(dir);
    expect(path.basename(file)).toMatch(/^2026-11-28-[0-9a-f]{12}\.png$/);
    expect((await readFile(file)).toString()).toBe("fake-png-bytes");
  });
});

const models = (ids: string[]) => new Response(JSON.stringify({ data: ids.map((id) => ({ id, active: true })) }));
const chat = (content: string) => new Response(JSON.stringify({ choices: [{ message: { content } }] }));
const posts = (f: ReturnType<typeof vi.fn>) => f.mock.calls.filter(([, i]) => (i as RequestInit | undefined)?.method === "POST").map(([, i]) => JSON.parse((i as RequestInit).body as string));

describe("pickVisionModel", () => {
  it("prefers Scout, then Maverick, then any vision id, else null", () => {
    expect(pickVisionModel(["openai/gpt-oss-120b", "meta-llama/llama-4-maverick-17b-128e-instruct", "meta-llama/llama-4-scout-17b-16e-instruct"])).toBe("meta-llama/llama-4-scout-17b-16e-instruct");
    expect(pickVisionModel(["whisper-large-v3", "meta-llama/llama-4-maverick-17b-128e-instruct"])).toBe("meta-llama/llama-4-maverick-17b-128e-instruct");
    expect(pickVisionModel(["qwen/qwen3-vl-32b"])).toBe("qwen/qwen3-vl-32b");
    expect(pickVisionModel(["openai/gpt-oss-120b", "qwen/qwen3.8-27b"])).toBe("qwen/qwen3.8-27b");
    expect(pickVisionModel(["qwen/qwen3-32b", "qwen/qwen3.8-27b", "meta-llama/llama-4-scout-17b-16e-instruct"])).toBe("meta-llama/llama-4-scout-17b-16e-instruct");
    expect(pickVisionModel(["openai/gpt-oss-120b", "qwen/qwen3-32b", "whisper-large-v3-turbo"])).toBeNull();
  });
});

describe("describeImages", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    resetVisionModelCache();
  });

  it("uses the vision model the account lists", async () => {
    vi.stubEnv("GROQ_API_KEY", "primary");
    vi.stubEnv("GROQ_API_KEY_BACKUP", "");
    const f = vi.fn(async (url: string) => (url.endsWith("/models") ? models(["openai/gpt-oss-120b", "meta-llama/llama-4-maverick-17b-128e-instruct"]) : chat('{"description":"ok"}')));
    vi.stubGlobal("fetch", f);
    await expect(describeImages(parseImages([PNG]), "x")).resolves.toEqual(["ok"]);
    expect(posts(f)[0].model).toBe("meta-llama/llama-4-maverick-17b-128e-instruct");
  });

  it("GROQ_VISION_MODEL wins without listing models", async () => {
    vi.stubEnv("GROQ_API_KEY", "primary");
    vi.stubEnv("GROQ_VISION_MODEL", "custom/vision");
    const f = vi.fn(async () => chat('{"description":"ok"}'));
    vi.stubGlobal("fetch", f);
    await describeImages(parseImages([PNG]), "x");
    expect(f).toHaveBeenCalledTimes(1);
    expect(posts(f)[0].model).toBe("custom/vision");
  });

  it("sends the image to the vision model and returns its description", async () => {
    vi.stubEnv("GROQ_API_KEY", "primary");
    vi.stubEnv("GROQ_API_KEY_BACKUP", "");
    const f = vi.fn(async (url: string) => (url.endsWith("/models") ? models([]) : chat('{"description":"A login form with a red error."}')));
    vi.stubGlobal("fetch", f);
    await expect(describeImages(parseImages([PNG]), "sửa lỗi")).resolves.toEqual(["A login form with a red error."]);
    const body = posts(f)[0];
    expect(body.model).toContain("llama-4-scout");
    expect(body.messages[1].content[1]).toEqual({ type: "image_url", image_url: { url: PNG } });
  });

  it("returns an empty note instead of throwing when Groq fails", async () => {
    vi.stubEnv("GROQ_API_KEY", "primary");
    vi.stubEnv("GROQ_API_KEY_BACKUP", "");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 404 })));
    await expect(describeImages(parseImages([PNG]), "x")).resolves.toEqual([""]);
  });
});

describe("assembleMarkdown with reference images", () => {
  const base: ForgeSections = { intent: "Fix it.", motionSpecs: "- a", guardrails: "- b", verification: "- [ ] c", upgradedTerms: [], suggestedSpecimenIds: [], nudges: [] };

  it.each(["standard", "short", "criteria"] as const)("lists paths and notes at the end (%s)", (format) => {
    const md = assembleMarkdown({ ...base, referenceImages: [{ path: "/p/a.png", note: "A form." }, { path: "/p/b.png", note: "" }] }, format);
    expect(md).toMatch(/## Reference Images\n.*\n- Image 1: `\/p\/a.png` — A form\.\n- Image 2: `\/p\/b.png` — /);
    expect(md).toContain(IMAGE_UNREAD);
  });

  it("adds nothing without images", () => {
    expect(assembleMarkdown(base)).not.toContain("Reference Images");
  });
});
