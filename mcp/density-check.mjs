import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { checkTargetUrl } from "./design-check.mjs";
import { densityReport, measureDensity } from "./density.mjs";

// impeccable 4.1 mở trình duyệt riêng trong binary. Đo song song, chỉ đợi thêm
// tối đa 800 ms sau khi quét xong, kể cả khi mốc chậm hoặc không tải được.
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

async function inspect({ url, compareUrl, capturedId, screenId, dir, app, browser, allowed }, signal, saveCurrent) {
  const screens = capturedId || screenId ? await readScreens(dir) : [];
  const find = id => id && screens.find(s => s.id === id && (!app || s.app.toLowerCase() === app.trim().toLowerCase()));
  const shot = find(capturedId);
  const ref = find(screenId);
  const baseline = !shot || (shot.device === ref?.device && shot.app === ref.app) ? ref?.density : null;
  if (capturedId && (!shot?.density || !compareUrl)) return densityReport(shot?.density, baseline);
  if (shot?.density) saveCurrent(shot.density);
  const device = shot || ref;
  const { width, height } = device?.density || { width: 1280, height: 800 }; // mặc định của impeccable
  const mobile = ["iphone", "ipad"].includes(device?.device);
  const { chromium } = await import("playwright-core");
  if (signal.aborted) return densityReport(null);
  const instance = await chromium.launch({ executablePath: browser, timeout: LOAD_MS });
  const close = () => instance.close().catch(() => {});
  signal.addEventListener("abort", close, { once: true });
  async function visit(target) {
    try {
      const page = await instance.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile,
        deviceScaleFactor: mobile ? 2 : 1, serviceWorkers: "block" });
      await page.route("**/*", route => {
        const request = route.request();
        if (request.isNavigationRequest() && !checkTargetUrl(request.url(), allowed).ok) return route.abort();
        return route.continue();
      });
      const response = await page.goto(target, { waitUntil: "load", timeout: LOAD_MS });
      if (!response?.ok() || !checkTargetUrl(page.url(), allowed).ok) return null;
      return await measureDensity(page);
    } catch {
      return null;
    }
  }
  try {
    if (signal.aborted) return densityReport(null);
    const [current, base] = await Promise.all([
      capturedId ? shot.density : visit(url).then(saveCurrent),
      compareUrl ? visit(compareUrl) : baseline,
    ]);
    return densityReport(current, base);
  } finally {
    signal.removeEventListener("abort", close);
    await close();
  }
}

export async function detectWithDensity(detect, options) {
  const controller = new AbortController();
  // Nếu mốc chậm, giữ số đo của trang đang kiểm.
  let current = null;
  const saveCurrent = value => (current = value);
  const density = inspect(options, controller.signal, saveCurrent).catch(() => densityReport(current));
  let timer;
  try {
    const rows = await detect;
    const layout = await Promise.race([density, new Promise(resolve => {
      timer = setTimeout(() => resolve(densityReport(current)), EXTRA_MS);
    })]);
    return { rows, layout };
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}
