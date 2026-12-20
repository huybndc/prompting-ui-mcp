// Run with e2e-queue against a local build. Keep the review queue synthetic.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const url = new URL("/studio?tab=review", process.env.RECIPE_BASE_URL || "http://127.0.0.1:3000");
const now = Date.now();
const name = "phone-01-So sánh.png";
const task = {
  id: "sample", project: "Demo", name: "Lịch tuần", status: "wait", latestMtimeMs: now,
  docPaths: [], questions: [], requests: [], log: [],
  files: [{ id: "sample1", name, displayName: name, type: "png", device: "phone",
    code: "phone-01", approved: false, changeRequested: false, mtimeMs: now, sizeBytes: 100 }],
};

const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM });
const failures = [];
try {
  for (const [width, height] of [[402, 874], [1440, 900], [900, 700]]) {
    const phone = width === 402;
    const page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone });
    await page.route("**/api/**", route => {
      const path = new URL(route.request().url()).pathname;
      if (path.startsWith("/api/mockups/files/")) {
        return route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"/>' });
      }
      return route.fulfill({ json: path === "/api/mockups"
        ? { open: [task], done: [], doneCount: 0, auth: { canWrite: true } }
        : { apps: [], screens: [], flows: [], patterns: [], presets: [], recipient: null } });
    });
    await page.goto(url.href);
    await page.locator("button.mrev-task").waitFor();
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.locator("body > main").evaluate(el => el.scrollWidth - el.clientWidth);
    if (overflow > 0) failures.push(width + "px - main overflow " + overflow);
    if (phone) {
      const controls = page.locator("header a, header button, .mrev-rail button:not(.mrev-task), .mrev-search input, .mrev-bar button");
      const { count, errors } = await controls.evaluateAll(elements => {
        const errors = [];
        let count = 0;
        for (const el of elements) {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          const label = el.getAttribute("aria-label") || el.innerText;
          if (r.width < 44 || r.height < 44) errors.push(label + " " + r.width + "×" + r.height);
          // Test the exposed part of horizontally scrolling tabs only.
          const clip = el.closest("nav, [role=tablist]")?.getBoundingClientRect();
          const left = Math.max(r.left, clip?.left ?? 0);
          const right = Math.min(r.right, clip?.right ?? innerWidth);
          if (right - left < 44 || r.height < 44) continue;
          count++;
          for (const x of [left + 1, (left + right) / 2, right - 1]) {
            for (const y of [r.top + 1, r.top + r.height / 2, r.bottom - 1]) {
              if (!el.contains(document.elementFromPoint(x, y))) errors.push(label + " missed at " + x + "," + y);
            }
          }
        }
        return { count, errors };
      });
      failures.push(...errors);
      if (count < 20) failures.push("Checked only " + count + " of 20 visible targets");
    }
    await page.close();
  }
  assert.deepEqual(failures, []);
  console.log("PASS - review touch targets and main width at 402, 1440 and 900 px");
} finally {
  await browser.close();
}
