import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const tab = readFileSync("src/components/studio/MockupReviewTab.tsx", "utf8");
const css = readFileSync("src/components/studio/MockupReviewTab.css", "utf8");

it("does not advertise Space for zoom", () => {
  expect(/<kbd>Space<\/kbd>|Space phóng to/.test(tab)).toBe(false);
});

it("uses the original image in the main preview and measures stage padding only once", () => {
  const media = tab.slice(tab.indexOf("function renderMedia"), tab.indexOf("function renderApproveButton"));
  expect(media.includes("thumbUrl(f, 640)")).toBe(false);
  expect(/cs\.padding\w+\) \+ 20/.test(tab)).toBe(false);
  expect(css.includes("padding: 14px 56px")).toBe(false);
});

it("only removes regular image frames in full-screen phone mode", () => {
  expect(css).toMatch(/\.mrev-full-phone \.mrev-frame\.zoomable\s*\{\s*padding: 0/);
  expect(/^\.mrev-frame\.zoomable\s*\{\s*padding: 0/m.test(css)).toBe(false);
});
