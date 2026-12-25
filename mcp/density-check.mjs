import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { checkTargetUrl } from "./design-check.mjs";
import { densityReport, measureDensity } from "./density.mjs";
import { inspectMarks } from "./marks-check.mjs";
import { inspectPhone, phoneViewport, watchErrors } from "./phone-check.mjs";

// Mốc so mật độ chỉ được chờ thêm 800 ms sau hai lượt quét kỹ thuật.
const SETTLE_MS = 800; // app-check chờ trang khởi tạo sau load
const EXTRA_MS = 800;
const LOAD_MS = 3_000;

async function readScreens(dir) {
  try {
    const data = JSON.parse(await readFile(join(dir, "index.json"), "utf8"));
    return Array.isArray(data.screens) ? data.screens : [];
  } catch {
    return [];
  }
}

async function inspect({ url, compareUrl, capturedId, screenId, dir, app, browser, allowed }, signal, state) {
  const screens = capturedId || screenId ? await readScreens(dir) : [];
  const find = id => id && screens.find(s => s.id === id && (!app || s.app.toLowerCase() === app.trim().toLowerCase()));
  const shot = find(capturedId);
  const ref = find(screenId);
  const phone = phoneViewport(shot, ref);
  state.current = shot?.density;
  if (!compareUrl && (!shot || (shot.device === ref?.device && shot.app === ref.app))) state.base = ref?.density;
  const device = shot || ref;
  const mobile = ["iphone", "ipad"].includes(device?.device);
  const { width, height } = device?.density || (device?.device === "iphone" ? phone : { width: 1280, height: 800 });
  const { chromium } = await import("playwright-core");
  if (signal.aborted) return;
  const instance = await chromium.launch({ executablePath: browser, timeout: LOAD_MS });
  const close = () => instance.close().catch(() => {});
  signal.addEventListener("abort", close, { once: true });
  async function visit(target, viewport, isMobile, checkPhone = false) {
    try {
      const page = await instance.newPage({ viewport, isMobile, hasTouch: isMobile,
        deviceScaleFactor: isMobile ? 2 : 1, serviceWorkers: "block", acceptDownloads: false });
      const errors = checkPhone ? watchErrors(page, viewport) : [];
      await page.route("**/*", route => {
        const request = route.request();
        if (request.isNavigationRequest() && !checkTargetUrl(request.url(), allowed).ok) return route.abort();
        return route.continue();
      });
      const response = await page.goto(target, { waitUntil: "load", timeout: LOAD_MS });
      if (!response?.ok() || !checkTargetUrl(page.url(), allowed).ok) return null;
      return { page, errors };
    } catch {
      return null;
    }
  }
  try {
    if (signal.aborted) return;
    // Ảnh chỉ lưu mật độ. Luôn kiểm DOM của URL, dùng chung trang nếu đang đo iPhone.
    const livePhone = visit(url, phone, true, true);
    async function measure(key, pending) {
      const loaded = await pending;
      if (loaded) state[key] = await measureDensity(loaded.page);
    }
    const density = Promise.all([
      !capturedId && measure("current", device?.device === "iphone" ? livePhone : visit(url, { width, height }, mobile)),
      compareUrl && (!capturedId || shot?.density) && measure("base", visit(compareUrl, { width, height }, mobile)),
    ]);
    const loaded = await livePhone;
    if (loaded) {
      const { page, errors } = loaded;
      await page.waitForTimeout(SETTLE_MS);
      if (checkTargetUrl(page.url(), allowed).ok) {
        state.phone = { ...await page.evaluate(inspectPhone, phone), errors };
        state.marks = await page.evaluate(inspectMarks);
      }
    }
    state.phoneDone();
    await density;
  } finally {
    signal.removeEventListener("abort", close);
    await close();
  }
}

export async function detectWithDensity(detect, options) {
  const controller = new AbortController();
  const { promise: phoneReady, resolve: phoneDone } = Promise.withResolvers();
  const state = { phoneDone };
  const inspection = inspect(options, controller.signal, state).catch(() => phoneDone());
  let timer;
  try {
    const rows = await detect;
    // Kể cả khi JavaScript của trang làm treo evaluate, MCP vẫn trả kết quả Impeccable.
    await Promise.race([phoneReady, new Promise(resolve => {
      timer = setTimeout(resolve, LOAD_MS + SETTLE_MS);
    })]);
    clearTimeout(timer);
    await Promise.race([inspection, new Promise(resolve => {
      timer = setTimeout(resolve, EXTRA_MS);
    })]);
    return { rows, layout: densityReport(state.current, state.base), phone: state.phone, marks: state.marks };
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}
