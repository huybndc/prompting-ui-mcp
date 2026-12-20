#!/usr/bin/env node
// E2E: Duyệt mockup giữ iframe HTML khi chuyển file.
// Usage:
//   node scripts/e2e-mockup-cache.mjs prepare <uiLabDir>   -> writes a task with 3 HTML files (~430 KB each)
//   e2e-queue node scripts/e2e-mockup-cache.mjs run <baseUrl> [rounds] -> A -> B -> A, prints JSON metrics
// `run` opens Chromium: always go through the shared E2E queue (`e2e-queue`), one browser suite at a time.
// Set E2E_UILAB=<uiLabDir> to also check that editing file A reloads its kept iframe.
// Start the dev server with UI_LAB_DIR=<uiLabDir> (and its own STUDIO_DIR, own port) before `run`.
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync, readdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";

const [, , cmd, arg, roundsArg] = process.argv;

function page(label, color) {
  const pad = `<!-- ${"x".repeat(430 * 1024)} -->`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${label}</title>
<style>html,body{margin:0;height:100%;background:${color};font:48px sans-serif}</style></head>
<body><main id="m">FILE ${label}</main>${pad}</body></html>`;
}

function chromiumPath() {
  if (process.env.STUDIO_CHROMIUM) return process.env.STUDIO_CHROMIUM;
  const base = path.join(os.homedir(), ".cache/ms-playwright");
  const dir = readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop();
  return path.join(base, dir, "chrome-headless-shell-linux64/chrome-headless-shell");
}

async function prepare(root) {
  const task = path.join(root, "Cache e2e (11-12)");
  await mkdir(task, { recursive: true });
  await writeFile(path.join(task, "laptop-01-file A.html"), page("A", "#1f6feb"));
  await writeFile(path.join(task, "laptop-02-file B.html"), page("B", "#2da44e"));
  await writeFile(path.join(task, "laptop-03-file C.html"), page("C", "#bf3989"));
  console.log(task);
}

/** Checks the visible stage iframe really shows "FILE <label>". */
async function assertShown(pg, label) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    const handle = await pg.$('.mrev-scroll:not([aria-hidden="true"]) iframe');
    const frame = handle && (await handle.contentFrame());
    const text = frame ? await frame.evaluate(() => document.getElementById("m")?.textContent ?? "").catch(() => "") : "";
    if (text === `FILE ${label}`) return;
    await pg.waitForTimeout(20);
  }
  throw new Error(`FILE ${label} never showed`);
}

/** In-page: ms from the click to the first frame where the visible stage iframe is file <label> and already loaded. */
async function armTimer(pg, label) {
  await pg.evaluate((label) => {
    window.__m = null;
    document.addEventListener(
      "click",
      () => {
        const t0 = performance.now();
        const tick = () => {
          const f = document.querySelector('.mrev-scroll:not([aria-hidden="true"]) iframe');
          if (f && f.title.endsWith(`file ${label}.html`) && f.dataset.loaded === "1") {
            window.__m = Math.round(performance.now() - t0);
          } else if (performance.now() - t0 < 15000) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { capture: true, once: true },
    );
  }, label);
}

const readTimer = async (pg) => {
  await pg.waitForFunction(() => window.__m !== null, null, { timeout: 15000 });
  return pg.evaluate(() => window.__m);
};

const thumb = (pg, label) => pg.locator(`.mrev-strip button[title$="file ${label}.html"]`).first();

async function run(base, rounds) {
  const browser = await chromium.launch({ executablePath: chromiumPath(), headless: true });
  const pg = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  // iframe load does not bubble, but capture on document sees it.
  await pg.addInitScript(() => {
    document.addEventListener("load", (e) => { if (e.target instanceof HTMLIFrameElement) e.target.dataset.loaded = "1"; }, true);
  });
  const htmlRequests = [];
  pg.on("request", (r) => {
    const u = new URL(r.url());
    if (/^\/api\/mockups\/files\/[^/]+$/.test(u.pathname)) htmlRequests.push({ at: performance.now(), url: u.pathname + u.search });
  });
  await pg.goto(`${base}/studio?tab=review`, { waitUntil: "networkidle", timeout: 120000 });
  await thumb(pg, "A").waitFor({ timeout: 60000 });
  await assertShown(pg, "A");
  await pg.waitForTimeout(1500);

  const results = [];
  for (let i = 0; i < rounds; i++) {
    await armTimer(pg, "B");
    await thumb(pg, "B").click();
    const toB = await readTimer(pg);
    await assertShown(pg, "B");
    await pg.waitForTimeout(800);
    const before = htmlRequests.length;
    await armTimer(pg, "A");
    await thumb(pg, "A").click();
    const toA = await readTimer(pg);
    await assertShown(pg, "A");
    await pg.waitForTimeout(800);
    const backReqs = htmlRequests.slice(before).map((r) => r.url);
    const parked = await pg.$$eval(".mrev-scroll", (els) =>
      els.map((el) => ({ hidden: el.getAttribute("aria-hidden") === "true", inert: el.hasAttribute("inert") })),
    );
    results.push({ round: i + 1, msToB: toB, msBackToA: toA, htmlRequestsBackToA: backReqs, stages: parked });
  }
  // File changed on disk -> the kept iframe of A must reload with the new content.
  let changed = null;
  if (process.env.E2E_UILAB) {
    const fileA = path.join(process.env.E2E_UILAB, "Cache e2e (11-12)", "laptop-01-file A.html");
    await writeFile(fileA, page("A2", "#1f6feb"));
    await pg.waitForTimeout(3500);
    const before = htmlRequests.length;
    await pg.evaluate(() => window.dispatchEvent(new Event("focus")));
    await assertShown(pg, "A2");
    changed = { reloaded: true, requests: htmlRequests.slice(before).map((r) => r.url) };
    await writeFile(fileA, page("A", "#1f6feb"));
  }
  await browser.close();
  console.log(JSON.stringify({ base, results, changed }, null, 2));
  const fail = results.some((r) => r.htmlRequestsBackToA.length > 0);
  process.exitCode = fail ? 1 : 0;
}

if (cmd === "prepare" && arg) await prepare(arg);
else if (cmd === "run" && arg) await run(arg, Number(roundsArg ?? 3));
else {
  console.error("usage: prepare <uiLabDir> | run <baseUrl> [rounds]");
  process.exit(2);
}
