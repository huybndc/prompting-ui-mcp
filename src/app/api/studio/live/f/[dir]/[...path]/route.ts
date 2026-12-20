import { readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { DEFAULT_ALLOWED_HOSTS, isAllowedHost } from "@/lib/origin-guard";
import { servablePath, servableRoots, tokenToDir } from "@/lib/studio-live";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

// Opaque origin: the mockup runs its scripts but cannot reach Prompting's storage or write APIs.
const CSP =
  "sandbox allow-scripts allow-forms allow-modals allow-popups; default-src * data: blob: 'unsafe-inline' 'unsafe-eval'; connect-src 'none'; form-action 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'";

const hosts = [...DEFAULT_ALLOWED_HOSTS, ...(process.env.PROMPTING_ALLOWED_HOSTS ?? "").split(",").map((h) => h.trim()).filter(Boolean)];

/** Serves a static mockup (and files beside it) from UI Lab or a Launcher project's repo. */
export async function GET(request: Request, { params }: { params: Promise<{ dir: string; path: string[] }> }) {
  if (!isAllowedHost(request.headers.get("host"), hosts) || request.headers.get("sec-fetch-site") === "cross-site") {
    return new Response("Forbidden", { status: 403 });
  }
  const { dir: token, path: parts } = await params;
  const dir = tokenToDir(token);
  const type = TYPES[path.extname(parts.at(-1) ?? "").toLowerCase()];
  if (!dir || !type || parts.some((p) => !p || p === "." || p === ".." || p.includes("/") || p.includes("\\"))) {
    return new Response("Not found", { status: 404 });
  }
  const realDir = await realpath(dir).catch(() => null);
  const file = realDir ? await servablePath(path.join(realDir, ...parts), await servableRoots()) : null;
  if (!realDir || !file || !file.startsWith(realDir + path.sep)) return new Response("Not found", { status: 404 });
  const buf = await readFile(file).catch(() => null);
  if (!buf) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(buf), {
    headers: {
      "content-type": type,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      ...(type.startsWith("text/html") || type === "image/svg+xml" ? { "content-security-policy": CSP } : {}),
    },
  });
}
