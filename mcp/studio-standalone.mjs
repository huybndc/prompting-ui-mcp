// Standalone in-process runner for prompting-studio MCP when the Next.js dev server is not running.
// Reuses the exact route handlers in src/app/api/studio/* and src/app/api/mockups/route.ts via Node's TS loader.
import { statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, "..");
const SRC_ROOT = path.join(ROOT, "src");

const SERVER_ONLY_URL = "data:text/javascript,export {};";
const NEXT_SERVER_URL =
  "data:text/javascript," +
  encodeURIComponent("export const NextResponse = { json: (data, init) => Response.json(data, init) };");

const CONNECT_ERROR_CODES = new Set(["ECONNREFUSED", "ENOENT", "ENOTFOUND"]);

/** True only when fetch failed before reaching the server (safe to fall back without replaying writes). */
export function isConnectError(err) {
  if (!err || typeof err !== "object") return false;
  if (typeof err.code === "string" && CONNECT_ERROR_CODES.has(err.code)) return true;
  if (Array.isArray(err.errors) && err.errors.some((e) => isConnectError(e))) return true;
  if (err.cause && err.cause !== err) return isConnectError(err.cause);
  return false;
}

let hooksRegistered = false;
const routeCache = new Map();

function isFile(p) {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
}

async function ensureHooks() {
  if (hooksRegistered) return;
  const mod = await import("node:module");
  if (typeof mod.registerHooks !== "function") {
    throw new Error(`Chế độ standalone cần Node >= 22.15 (hiện tại: ${process.version}). Hãy nâng Node hoặc bật dev server (npm run dev).`);
  }
  hooksRegistered = true;
  if (!process.env.STUDIO_FLOWS_DIR) process.env.STUDIO_FLOWS_DIR = path.join(ROOT, "docs", "flows");

  const resolveTs = (base) => {
    for (const candidate of [`${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")]) {
      if (isFile(candidate)) return pathToFileURL(candidate).href;
    }
    return null;
  };

  mod.registerHooks({
    resolve(specifier, context, next) {
      if (specifier === "server-only") return { url: SERVER_ONLY_URL, shortCircuit: true };
      if (specifier === "next/server") return { url: NEXT_SERVER_URL, shortCircuit: true };
      if (specifier.startsWith("@/")) {
        const hit = resolveTs(path.join(SRC_ROOT, specifier.slice(2)));
        if (hit) return next(hit, context);
      }
      if (/^\.\.?\//.test(specifier) && !path.extname(specifier) && context.parentURL?.startsWith("file:")) {
        const parentFile = fileURLToPath(context.parentURL);
        if (parentFile.startsWith(SRC_ROOT + path.sep)) {
          const hit = resolveTs(path.resolve(path.dirname(parentFile), specifier));
          if (hit) return next(hit, context);
        }
      }
      return next(specifier, context);
    },
    load(url, context, next) {
      if (url.endsWith(".ts") || url.endsWith(".tsx")) {
        return next(url, { ...context, format: "module-typescript" });
      }
      return next(url, context);
    },
  });
}

async function loadRoute(relPath) {
  await ensureHooks();
  if (!routeCache.has(relPath)) {
    const abs = path.join(ROOT, relPath);
    routeCache.set(relPath, import(pathToFileURL(abs).href));
  }
  return routeCache.get(relPath);
}

function matchRoute(pathname) {
  if (pathname === "/api/studio") return { file: "src/app/api/studio/route.ts", params: {} };
  if (pathname === "/api/studio/capture") return { file: "src/app/api/studio/capture/route.ts", params: {} };
  if (pathname === "/api/studio/screens") return { file: "src/app/api/studio/screens/route.ts", params: {} };
  if (pathname === "/api/studio/coverage") return { file: "src/app/api/studio/coverage/route.ts", params: {} };
  if (pathname === "/api/studio/flows/run") return { file: "src/app/api/studio/flows/run/route.ts", params: {} };
  if (pathname === "/api/mockups") return { file: "src/app/api/mockups/route.ts", params: {} };
  const screenMatch = pathname.match(/^\/api\/studio\/screens\/([^/]+)$/);
  if (screenMatch) return { file: "src/app/api/studio/screens/[id]/route.ts", params: { id: decodeURIComponent(screenMatch[1]) } };
  const imageMatch = pathname.match(/^\/api\/studio\/image\/([^/]+)$/);
  if (imageMatch) return { file: "src/app/api/studio/image/[id]/route.ts", params: { id: decodeURIComponent(imageMatch[1]) } };
  return null;
}

/** Invoke a Prompting API route directly in-process without starting Next.js. */
export async function callLocalRoute(routePath, init = {}) {
  const url = new URL(routePath, "http://localhost:3000");
  const matched = matchRoute(url.pathname);
  if (!matched) {
    return Response.json({ error: `Route không hỗ trợ chế độ standalone: ${url.pathname}` }, { status: 404 });
  }
  const mod = await loadRoute(matched.file);
  const method = (init.method || "GET").toUpperCase();
  const handler = mod[method];
  if (typeof handler !== "function") {
    return Response.json({ error: `Method ${method} không hỗ trợ trên ${url.pathname}` }, { status: 405 });
  }
  const headers = new Headers(init.headers || {});
  if (!headers.has("host")) headers.set("host", "localhost:3000");
  const req = new Request(url.toString(), {
    method,
    headers,
    body: method === "GET" || method === "HEAD" ? undefined : init.body,
  });
  return handler(req, { params: Promise.resolve(matched.params) });
}
