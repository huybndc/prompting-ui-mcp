// Run against a local Studio with an open mockup. Intercept replies so no real decision is sent.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const recipient = { id: "test", title: "Prompting - Đầu não tối ưu Catalog và Studio" };
  const sent = [];
  await page.route("**/api/mockups/*/reply", route => {
    if (route.request().method() === "POST") sent.push(route.request().postDataJSON());
    return route.fulfill({ json: { recipient } });
  });
  await page.goto(new URL("/studio?tab=review", process.env.RECIPE_BASE_URL || "http://127.0.0.1:3000").href);
  const panel = page.getByRole("region", { name: "Trả lời" });
  const send = panel.getByRole("button", { name: "Gửi", exact: true });
  await send.waitFor();
  await page.getByText(recipient.title, { exact: true }).waitFor();
  const toggle = panel.getByRole("button", { name: /Lý do sửa \(tùy chọn\)/ });
  assert.equal(await toggle.count(), 1, "Missing reasons disclosure under Ghi chú");
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  const chips = panel.locator("button[aria-pressed]");
  assert.equal(await chips.count(), 0);
  await panel.getByRole("textbox").press("Tab");
  assert(await toggle.evaluate(el => el.matches(":focus")));
  await toggle.press("Enter");
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  const names = ["Chật/bày nhiều", "Lệch phong cách app", "Thiếu điều khiển", "Màu/gu"];
  assert.deepEqual(await chips.allTextContents(), names);
  const [a,b,c,d] = await chips.evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()));
  assert(a.x === c.x && b.x === d.x && a.y === b.y && c.y === d.y && a.right <= b.left && a.bottom <= c.top);
  await chips.first().press("Space");
  await chips.last().click();
  assert.deepEqual(await chips.evaluateAll(els => els.map(el => el.ariaPressed)), ["true","false","false","true"]);
  assert.match(await toggle.innerText(), /2 đã chọn/);
  assert(await send.evaluate(el => el.getBoundingClientRect().bottom <= el.closest(".mrev-pbody").getBoundingClientRect().bottom));
  await toggle.click();
  assert.equal(await chips.count(), 0);
  assert.match(await toggle.innerText(), /2 đã chọn/);
  await toggle.click();
  await chips.first().click();
  assert.match(await toggle.innerText(), /1 đã chọn/);
  await chips.last().press("Enter");
  assert.doesNotMatch(await toggle.innerText(), /đã chọn/);
  await chips.nth(1).click();
  await chips.nth(2).click();
  await toggle.click();
  await send.click();
  await page.getByText("Trả lời lại").waitFor();
  assert.deepEqual(sent.map(body => body.reasons), [names.slice(1, 3)]);
  console.log("PASS - keyboard, 2x2, multi-select, count, collapse, recipient, send");
} finally {
  await browser.close();
}
