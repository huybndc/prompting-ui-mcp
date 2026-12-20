/** Browser side of Forge image attachments. Limits mirror src/lib/forge-images.ts (server-only). */

export const MAX_FORGE_IMAGES = 3;
export const MAX_IMAGE_SIDE = 1600;
/** Decoded bytes the server accepts per image. */
export const MAX_IMAGE_BYTES = 2_500_000;
const ACCEPTED = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export interface ForgeImage {
  id: string;
  dataUrl: string;
}

/** Scale (w, h) down so the long side is at most `max`; never scales up. */
export function fitSize(w: number, h: number, max = MAX_IMAGE_SIDE): { w: number; h: number } {
  const long = Math.max(w, h);
  if (long <= max || long <= 0) return { w, h };
  const k = max / long;
  return { w: Math.round(w * k), h: Math.round(h * k) };
}

/** Bytes encoded in a base64 data URL. */
export function dataUrlBytes(url: string): number {
  const b64 = url.slice(url.indexOf(",") + 1);
  return Math.floor((b64.length * 3) / 4) - (b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0);
}

export function isAcceptedImage(file: { type: string }): boolean {
  return ACCEPTED.includes(file.type);
}

/** Image files from a paste or drop, in order. */
export function imageFiles(list: FileList | DataTransferItemList | null | undefined): File[] {
  if (!list) return [];
  const out: File[] = [];
  for (const item of Array.from(list as ArrayLike<File | DataTransferItem>)) {
    const file = item instanceof File ? item : item.kind === "file" ? item.getAsFile() : null;
    if (file && file.type.startsWith("image/")) out.push(file);
  }
  return out;
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

/**
 * Returns a data URL the server will accept, or null. Large images are redrawn on a canvas
 * (long side ≤ 1600 px, JPEG for photos, PNG kept when it already fits) to stay under Groq's 4 MB limit.
 */
export async function prepareImage(file: File): Promise<string | null> {
  if (!isAcceptedImage(file)) return null;
  const original = await readAsDataUrl(file);
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return null;
  const { w, h } = fitSize(bitmap.width, bitmap.height);
  if (w === bitmap.width && dataUrlBytes(original) <= MAX_IMAGE_BYTES) {
    bitmap.close();
    return original;
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  let url = canvas.toDataURL("image/png");
  if (dataUrlBytes(url) > MAX_IMAGE_BYTES) url = canvas.toDataURL("image/jpeg", 0.85);
  return dataUrlBytes(url) <= MAX_IMAGE_BYTES ? url : null;
}
