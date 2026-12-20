import "server-only";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { groqJSON, groqModels } from "./groq";

/** Images pasted into Forge: saved for the coding agent, and read by a Groq vision model for the prompt. */

export const MAX_IMAGES = 3;
/** Decoded bytes per image. Base64 adds a third, and Groq refuses base64 requests above 4 MB. */
export const MAX_IMAGE_BYTES = 2_500_000;
const VISION_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct";
const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };
const DATA_URL_RE = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$/;

export interface ForgeImageInput {
  mime: string;
  bytes: Buffer;
  dataUrl: string;
}

/** Keeps at most MAX_IMAGES valid PNG/JPEG/WebP/GIF data URLs under the size limit; drops the rest. */
export function parseImages(v: unknown): ForgeImageInput[] {
  if (!Array.isArray(v)) return [];
  const out: ForgeImageInput[] = [];
  for (const item of v) {
    if (out.length >= MAX_IMAGES) break;
    const url = typeof item === "string" ? item : item && typeof item === "object" ? (item as { dataUrl?: unknown }).dataUrl : undefined;
    if (typeof url !== "string" || url.length > MAX_IMAGE_BYTES * 1.4) continue;
    const m = DATA_URL_RE.exec(url);
    if (!m) continue;
    const bytes = Buffer.from(m[2], "base64");
    if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) continue;
    out.push({ mime: m[1], bytes, dataUrl: url });
  }
  return out;
}

export function uploadDir(): string {
  return process.env.FORGE_UPLOAD_DIR || path.join(process.cwd(), ".forge-uploads");
}

/** Writes each image as <date>-<hash>.<ext> (same image → same file) and returns absolute paths. */
export async function saveImages(images: ForgeImageInput[], now = new Date()): Promise<string[]> {
  if (!images.length) return [];
  const dir = uploadDir();
  await mkdir(dir, { recursive: true });
  const day = now.toISOString().slice(0, 10);
  return Promise.all(
    images.map(async (img) => {
      const hash = createHash("sha256").update(img.bytes).digest("hex").slice(0, 12);
      const file = path.join(dir, `${day}-${hash}.${EXT[img.mime]}`);
      await writeFile(file, img.bytes);
      return file;
    }),
  );
}

const VISION_PROMPT = `You describe one screenshot or image for a developer who is writing a task for a coding agent.
Return JSON {"description": string}: 2-4 plain English sentences. Say what the screen or object is, quote any visible error text or labels exactly, and point out anything that looks broken (overlap, cut-off text, misalignment, wrong state). No guessing about code. No emoji.`;

const VISION_RE = /llama-4|vision|(^|[-/])vl([-/]|$)|-vl-/i;
let visionCache: { model: string; at: number } | null = null;

/** Picks a vision model id from a model list: Llama 4 Scout first, then any other vision id, then a multimodal Qwen. */
export function pickVisionModel(ids: string[]): string | null {
  const vision = ids.filter((id) => VISION_RE.test(id));
  // Qwen 3.5 and later are natively multimodal, so they are the fallback when no id says "vision".
  const qwen = ids.find((id) => /qwen3\.([5-9]|\d{2,})/i.test(id));
  return vision.find((id) => /scout/i.test(id)) ?? vision.find((id) => /maverick/i.test(id)) ?? vision[0] ?? qwen ?? null;
}

/** GROQ_VISION_MODEL if set, else the account's own vision model (looked up once an hour), else the default. */
export async function resolveVisionModel(): Promise<string> {
  if (process.env.GROQ_VISION_MODEL) return process.env.GROQ_VISION_MODEL;
  if (visionCache && Date.now() - visionCache.at < 3_600_000) return visionCache.model;
  const ids = await groqModels();
  const found = pickVisionModel(ids);
  if (!found) console.warn(`[forge-images] no vision model among ${ids.length} Groq models: ${ids.join(", ")}`);
  if (found) {
    visionCache = { model: found, at: Date.now() };
    return found;
  }
  return VISION_MODEL;
}

/** Test hook. */
export function resetVisionModelCache() {
  visionCache = null;
}

/** One vision call per image so each stays under Groq's request limit. Returns "" for an image it could not read. */
export async function describeImages(images: ForgeImageInput[], hint: string): Promise<string[]> {
  if (!images.length) return [];
  const model = await resolveVisionModel();
  return Promise.all(
    images.map(async (img) => {
      try {
        const { data } = await groqJSON<{ description?: unknown }>(
          [
            { role: "system", content: VISION_PROMPT },
            {
              role: "user",
              content: [
                { type: "text", text: `The user's request (Vietnamese), for context only: ${hint.slice(0, 600)}` },
                { type: "image_url", image_url: { url: img.dataUrl } },
              ],
            },
          ],
          0.2,
          model,
        );
        return typeof data.description === "string" ? data.description.trim().slice(0, 800) : "";
      } catch (err) {
        // Status only (groq.ts never echoes bodies), so a missing vision model shows up in the dev log.
        console.warn(`[forge-images] vision failed (${model}): ${err instanceof Error ? err.message : "unknown"}`);
        return "";
      }
    }),
  );
}
