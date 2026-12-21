import "server-only";
import { measureDensity, type Density } from "../../mcp/density.mjs";
import { randomUUID } from "node:crypto";
import { appendFile, mkdir, open, readFile, readdir, rename, rm, stat, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import {
  DEVICES,
  MAX_PNG_BYTES,
  buildStepReport,
  checkCaptureUrl,
  isPng,
  pngSize,
  suggestTargets,
  summarizeStepAction,
  type BatchStateItem,
  type CaptureStepReport,
  type DeviceId,
  type Screen as StoredScreen,
  type ScreenReview,
  type Step,
  type StepReportItem,
} from "./studio";

type Screen = StoredScreen & { density?: Density | null };

export const STUDIO_DIR = process.env.STUDIO_DIR || path.join(process.cwd(), ".studio");
const INDEX = path.join(STUDIO_DIR, "index.json");
const INDEX_LOCK = path.join(STUDIO_DIR, "index.lock");
const PREFS = path.join(STUDIO_DIR, "prefs.json");
const IMG = path.join(STUDIO_DIR, "img");
const LOG = path.join(STUDIO_DIR, "log.jsonl");
const ID_RE = /^[0-9a-f-]{36}$/;

export type StudioPrefs = {
  presets: unknown[];
  /** App name → "địa chỉ gốc" (origin) that "Chạy thật" tries when a saved port is dead. */
  roots: Record<string, string>;
};

function cleanRoots(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [app, v] of Object.entries(raw as Record<string, unknown>).slice(0, 200)) {
    const u = typeof v === "string" ? checkCaptureUrl(v, allowedHosts()) : null;
    if (u && app.length <= 80) out[app] = u.origin;
  }
  return out;
}

export async function readPrefs(): Promise<StudioPrefs> {
  try {
    const data = JSON.parse(await readFile(PREFS, "utf8"));
    return { presets: Array.isArray(data?.presets) ? data.presets.slice(0, 30) : [], roots: cleanRoots(data?.roots) };
  } catch {
    return { presets: [], roots: {} };
  }
}

/** Fields left out keep their saved value. */
export async function writePrefs(next: Partial<StudioPrefs>): Promise<StudioPrefs> {
  return locked(async () => {
    const cur = await readPrefs();
    const clean: StudioPrefs = {
      presets: Array.isArray(next.presets) ? next.presets.slice(0, 30) : cur.presets,
      roots: next.roots ? cleanRoots(next.roots) : cur.roots,
    };
    await mkdir(STUDIO_DIR, { recursive: true });
    const tmp = `${PREFS}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(clean, null, 2));
    await rename(tmp, PREFS);
    return clean;
  });
}

/** Saves or (with root = null) forgets one app's root address. */
export async function setAppRoot(app: string, root: string | null): Promise<StudioPrefs> {
  const cur = await readPrefs();
  const roots = { ...cur.roots };
  if (root) roots[app] = root;
  else delete roots[app];
  return writePrefs({ roots });
}

/** One JSON line per library call, so agent sessions can be measured later (time, failures, who). */
export async function logEvent(e: Record<string, unknown>) {
  await mkdir(STUDIO_DIR, { recursive: true }).catch(() => undefined);
  await appendFile(LOG, `${JSON.stringify({ at: new Date().toISOString(), ...e })}\n`).catch(() => undefined);
}

export const allowedHosts = () =>
  (process.env.STUDIO_ALLOWED_HOSTS || "").split(",").map((h) => h.trim()).filter(Boolean);

const LOCK_TIMEOUT_MS = 15_000;
const STALE_LOCK_MS = 30_000;

async function acquireFileLock(): Promise<() => Promise<void>> {
  await mkdir(STUDIO_DIR, { recursive: true });
  const deadline = Date.now() + LOCK_TIMEOUT_MS;
  while (true) {
    try {
      const fh = await open(INDEX_LOCK, "wx");
      await fh.writeFile(`${process.pid}\n`).catch(() => undefined);
      await fh.close();
      return async () => {
        await unlink(INDEX_LOCK).catch(() => undefined);
      };
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code !== "EEXIST") throw err;
      const st = await stat(INDEX_LOCK).catch(() => null);
      if (st && Date.now() - st.mtimeMs > STALE_LOCK_MS) {
        await unlink(INDEX_LOCK).catch(() => undefined);
        continue;
      }
      if (Date.now() >= deadline) {
        throw new Error("Hết thời gian chờ khóa tệp index.json");
      }
      await new Promise((r) => setTimeout(r, 10 + Math.floor(Math.random() * 15)));
    }
  }
}

let chain: Promise<unknown> = Promise.resolve();
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = async () => {
    const release = await acquireFileLock();
    try {
      return await fn();
    } finally {
      await release();
    }
  };
  const next = chain.then(run, run);
  chain = next.catch(() => undefined);
  return next;
}

export async function listScreens(): Promise<Screen[]> {
  try {
    const data = JSON.parse(await readFile(INDEX, "utf8"));
    return Array.isArray(data?.screens) ? data.screens : [];
  } catch {
    return [];
  }
}

async function saveIndex(screens: Screen[]) {
  await mkdir(STUDIO_DIR, { recursive: true });
  const tmp = `${INDEX}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, JSON.stringify({ screens }, null, 2));
  await rename(tmp, INDEX);
}

export function imagePath(id: string): string | null {
  return ID_RE.test(id) ? path.join(IMG, `${id}.png`) : null;
}

export async function readImage(id: string): Promise<Buffer | null> {
  const p = imagePath(id);
  if (!p) return null;
  return readFile(p).catch(() => null);
}

const SCALED_CACHE = new Map<string, Buffer>();

export async function readScaledImage(id: string, scale: number): Promise<Buffer | null> {
  const png = await readImage(id);
  if (!png) return null;
  if (scale >= 1) return png;
  const key = `${id}:${scale}`;
  const cached = SCALED_CACHE.get(key);
  if (cached) return cached;
  const size = pngSize(png);
  if (!size) return png;
  const targetW = Math.max(1, Math.round(size.width * scale));
  const targetH = Math.max(1, Math.round(size.height * scale));
  const { chromium } = await import("playwright-core");
  const browser = await chromium.launch({ executablePath: await findChromium() });
  try {
    const page = await browser.newPage({ viewport: { width: targetW, height: targetH }, deviceScaleFactor: 1 });
    const dataUrl = `data:image/png;base64,${png.toString("base64")}`;
    await page.setContent(
      `<!doctype html><html><body style="margin:0;overflow:hidden"><img src="${dataUrl}" style="display:block;width:${targetW}px;height:${targetH}px" /></body></html>`,
      { waitUntil: "load" },
    );
    const out = await page.screenshot({ type: "png" });
    if (SCALED_CACHE.size > 40) {
      const first = SCALED_CACHE.keys().next().value;
      if (first) SCALED_CACHE.delete(first);
    }
    SCALED_CACHE.set(key, out);
    return out;
  } finally {
    await browser.close();
  }
}

export async function updateScreenReview(id: string, review: ScreenReview): Promise<Screen | null> {
  if (!imagePath(id)) return null;
  return locked(async () => {
    const all = await listScreens();
    const idx = all.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], review };
    await saveIndex(all);
    return all[idx];
  });
}

type NewScreen = Omit<Screen, "id" | "createdAt" | "width" | "height">;

export async function addScreen(meta: NewScreen, png: Buffer): Promise<Screen> {
  if (!isPng(png) || png.length > MAX_PNG_BYTES) throw new Error("Ảnh phải là PNG dưới 10MB");
  const size = pngSize(png)!;
  const screen: Screen = { ...meta, id: randomUUID(), createdAt: new Date().toISOString(), ...size };
  await mkdir(IMG, { recursive: true });
  await writeFile(imagePath(screen.id)!, png);
  return locked(async () => {
    const all = await listScreens();
    all.push(screen);
    await saveIndex(all);
    return screen;
  });
}

export async function removeScreen(id: string): Promise<boolean> {
  const removed = await removeScreens([id]);
  return removed.length > 0;
}

export async function removeScreens(ids: string[]): Promise<Screen[]> {
  const validIds = new Set(ids.filter((id) => Boolean(imagePath(id))));
  if (validIds.size === 0) return [];
  return locked(async () => {
    const all = await listScreens();
    const removed: Screen[] = [];
    const keep: Screen[] = [];
    for (const s of all) {
      if (validIds.has(s.id)) removed.push(s);
      else keep.push(s);
    }
    if (removed.length === 0) return [];
    await saveIndex(keep);
    await Promise.all(
      removed.map((s) => {
        const p = imagePath(s.id);
        return p ? rm(p, { force: true }) : Promise.resolve();
      }),
    );
    return removed;
  });
}

type Page = import("playwright-core").Page;

const target = (page: Page, sel: string) =>
  /^(text=|css=|xpath=|role=|[#.\[]|\w+\[)/.test(sel) || /^(input|button|a|textarea|select)\b/.test(sel)
    ? page.locator(sel).first()
    : page.getByText(sel, { exact: false }).first();

/** Visible labels of clickable/fillable controls, for "did you mean" hints. */
async function visibleControls(page: Page): Promise<string[]> {
  return page
    .locator("button, a, [role=button], [role=tab], [role=menuitem], [role=link], summary, label, input, textarea, select")
    .evaluateAll((els) =>
      els
        .filter((el) => {
          const r = (el as HTMLElement).getBoundingClientRect();
          return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
        })
        .map((el) => {
          const h = el as HTMLInputElement;
          return (h.getAttribute("aria-label") || h.innerText || h.placeholder || h.value || "").trim();
        }),
    )
    .catch(() => [] as string[]);
}

async function why(page: Page, sel: string, e: unknown) {
  const loc = target(page, sel);
  const n = await loc.count().catch(() => 0);
  if (n === 0) {
    const near = suggestTargets(sel, await visibleControls(page));
    return `không tìm thấy phần tử này trên trang${near.length ? `. Đang hiện: ${near.map((t) => JSON.stringify(t)).join(", ")}` : ""}`;
  }
  if (!(await loc.isVisible().catch(() => false))) return "có phần tử nhưng đang ẩn ở cỡ màn này (mở menu trước, hoặc thêm optional: true)";
  const msg = e instanceof Error ? e.message.split("\n")[0] : "lỗi";
  if (/Timeout \d+ms exceeded/.test(msg)) return "có phần tử nhưng không bấm/gõ được trong 8 giây (bị lớp khác che, đang disabled, hoặc trang chưa xong)";
  return msg;
}

async function runSteps(page: Page, steps: Step[], base: URL, device: DeviceId): Promise<CaptureStepReport> {
  const report: StepReportItem[] = [];
  for (const [i, s] of steps.entries()) {
    const meta = summarizeStepAction(s);
    if ("mock" in s) {
      report.push({ index: i + 1, ...meta, status: "mocked" });
      continue;
    }
    const sel = "click" in s ? s.click : "fill" in s ? s.fill : "expect" in s ? s.expect : undefined;
    try {
      if (sel && "optional" in s && s.optional && !(await target(page, sel).isVisible().catch(() => false))) {
        report.push({ index: i + 1, ...meta, status: "skipped", reason: "không hiện ở cỡ màn này" });
        continue;
      }
      if ("click" in s) await target(page, s.click).click({ timeout: 8_000 });
      else if ("fill" in s) await target(page, s.fill).fill(s.value, { timeout: 8_000 });
      else if ("expect" in s) await target(page, s.expect).waitFor({ state: "visible", timeout: 8_000 });
      else if ("press" in s) await page.keyboard.press(s.press);
      else if ("wait" in s) await page.waitForTimeout(s.wait);
      else await page.goto(new URL(s.goto, base).href, { waitUntil: "networkidle", timeout: 20_000 });
      if (!("wait" in s)) await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => undefined);
      report.push({ index: i + 1, ...meta, status: "ran" });
    } catch (e) {
      const reason = sel ? await why(page, sel, e) : e instanceof Error ? e.message.split("\n")[0] : "lỗi";
      throw new Error(`${DEVICES[device].label}, bước ${i + 1} (${JSON.stringify(s)}) thất bại: ${reason}`);
    }
  }
  return buildStepReport(device, report);
}

/**
 * Playwright refuses to download browsers for Ubuntu 26.04, so reuse whichever headless shell is
 * already in the cache (newest first) unless STUDIO_CHROMIUM points elsewhere.
 */
async function findChromium(): Promise<string | undefined> {
  if (process.env.STUDIO_CHROMIUM) return process.env.STUDIO_CHROMIUM;
  const cache = path.join(homedir(), ".cache", "ms-playwright");
  const dirs = (await readdir(cache).catch(() => [] as string[]))
    .filter((d) => d.startsWith("chromium_headless_shell-"))
    .sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]));
  for (const d of dirs) {
    const exe = path.join(cache, d, "chrome-headless-shell-linux64", "chrome-headless-shell");
    if (await stat(exe).then((s) => s.isFile(), () => false)) return exe;
  }
  return undefined;
}

export type CaptureResult = {
  screens: Screen[];
  stepReports: CaptureStepReport[];
};

type SingleCaptureTask = {
  app: string;
  name: string;
  state?: string;
  url: string;
  devices: DeviceId[];
  source: Screen["source"];
  by?: string;
  note?: string;
  review?: ScreenReview;
  waitMs?: number;
  fullPage?: boolean;
  steps?: Step[];
  /** Path of the static .html behind a URL, saved so "Chạy thật" survives the port going away. */
  fileFor?: (url: string) => Promise<string | null>;
};

async function runCaptureOnBrowser(
  browser: import("playwright-core").Browser,
  opts: SingleCaptureTask,
): Promise<CaptureResult> {
  const url = checkCaptureUrl(opts.url, allowedHosts());
  if (!url) throw new Error("Chỉ chụp được trang chạy trên máy này (localhost)");
  const out: Screen[] = [];
  const stepReports: CaptureStepReport[] = [];
  const file = (await opts.fileFor?.(url.href).catch(() => null)) ?? undefined;
  for (const device of opts.devices) {
    const d = DEVICES[device];
    const ctx = await browser.newContext({
      viewport: { width: d.width, height: d.height },
      deviceScaleFactor: d.scale,
      isMobile: d.mobile,
      hasTouch: d.mobile,
    });
    try {
      const page = await ctx.newPage();
      for (const m of (opts.steps ?? []).filter((s): s is Extract<Step, { mock: string }> => "mock" in s)) {
        await page.route((u) => u.href.includes(m.mock), async (route) => {
          const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
          if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors }).catch(() => undefined);
          if (m.delay) await new Promise((r) => setTimeout(r, m.delay));
          if (m.abort) return route.abort("internetdisconnected").catch(() => undefined);
          return route
            .fulfill({ status: m.status, body: m.body ?? "", headers: { ...cors, "content-type": "application/json" } })
            .catch(() => undefined);
        });
      }
      await page.goto(url.href, { waitUntil: "networkidle", timeout: 30_000 }).catch(async () => {
        await page.waitForLoadState("load", { timeout: 5_000 }).catch(() => undefined);
      });
      await page.waitForTimeout(Math.min(Math.max(opts.waitMs ?? 600, 0), 10_000));
      stepReports.push(await runSteps(page, opts.steps ?? [], url, device));
      const now = checkCaptureUrl(page.url(), allowedHosts());
      if (!now) throw new Error("Kịch bản đã rời khỏi app trên máy này, không chụp");
      await page.addStyleTag({ content: "nextjs-portal{display:none!important}" }).catch(() => undefined);
      const density = await measureDensity(page);
      const png = await page.screenshot({ type: "png", fullPage: Boolean(opts.fullPage) });
      out.push(
        await addScreen(
          {
            density,
            app: opts.app,
            name: opts.name,
            state: opts.state,
            device,
            source: opts.source,
            by: opts.by,
            url: url.href,
            ...(file ? { file } : {}),
            note: opts.note,
            ...(opts.review ? { review: opts.review } : {}),
          },
          png,
        ),
      );
    } finally {
      await ctx.close();
    }
  }
  return { screens: out, stepReports };
}

export async function capture(opts: SingleCaptureTask): Promise<CaptureResult> {
  if (!checkCaptureUrl(opts.url, allowedHosts())) {
    throw new Error("Chỉ chụp được trang chạy trên máy này (localhost)");
  }
  const { chromium } = await import("playwright-core");
  const browser = await chromium.launch({ executablePath: await findChromium() });
  try {
    return await runCaptureOnBrowser(browser, opts);
  } finally {
    await browser.close();
  }
}

export async function captureBatch(opts: {
  app: string;
  name: string;
  baseUrl?: string;
  devices: DeviceId[];
  source: Screen["source"];
  by?: string;
  note?: string;
  review?: ScreenReview;
  waitMs?: number;
  fullPage?: boolean;
  states: BatchStateItem[];
  fileFor?: SingleCaptureTask["fileFor"];
}): Promise<CaptureResult> {
  const tasks: SingleCaptureTask[] = opts.states.map((st) => {
    const rawUrl = st.url || opts.baseUrl || "";
    if (!checkCaptureUrl(rawUrl, allowedHosts())) {
      throw new Error(`URL không hợp lệ ở trạng thái "${st.state || "Mặc định"}" (chỉ nhận localhost)`);
    }
    return {
      app: opts.app,
      name: opts.name,
      state: st.state,
      url: rawUrl,
      devices: opts.devices,
      source: opts.source,
      by: opts.by,
      note: st.note ?? opts.note,
      review: st.review ?? opts.review,
      waitMs: opts.waitMs,
      fullPage: opts.fullPage,
      steps: st.steps,
      fileFor: opts.fileFor,
    };
  });
  const { chromium } = await import("playwright-core");
  const browser = await chromium.launch({ executablePath: await findChromium() });
  try {
    const screens: Screen[] = [];
    const stepReports: CaptureStepReport[] = [];
    for (const task of tasks) {
      const res = await runCaptureOnBrowser(browser, task);
      screens.push(...res.screens);
      stepReports.push(...res.stepReports);
    }
    return { screens, stepReports };
  } finally {
    await browser.close();
  }
}
