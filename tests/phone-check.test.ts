import { expect, it } from "vitest";
// @ts-expect-error plain .mjs
import { phoneFindings, phoneViewport } from "../mcp/phone-check.mjs";

const iphone = { device: "iphone", width: 804, height: 1748, density: { width: 390, height: 844 } };
const desktop = { device: "desktop", density: { width: 1280, height: 720 } };

it("ưu tiên khổ CSS iPhone đã chụp, sau đó mốc iPhone, không lấy cỡ PNG hay desktop", () => {
  expect(phoneViewport(iphone, { ...iphone, density: { width: 320, height: 640 } })).toEqual(iphone.density);
  expect(phoneViewport(desktop, iphone)).toEqual(iphone.density);
  expect(phoneViewport(undefined, iphone)).toEqual(iphone.density);
  expect(phoneViewport({ ...iphone, density: undefined }, desktop)).toEqual({ width: 402, height: 874 });
  expect(phoneViewport(desktop)).toEqual({ width: 402, height: 874 });
});

const target = { width: 44, height: 44, detail: "button", labels: [], font: 16 };
const measurements = {
  controls: [
    target, { ...target, width: 43.99, detail: "narrow" }, { ...target, height: 43, detail: "short" },
    { ...target, width: 12, labels: [target] }, { ...target, font: 15.5, detail: "field" },
  ],
  widths: [{ detail: "main", width: 402, limit: 402 }, { detail: "article", width: 403, limit: 402 }],
  errors: ["error"], overlaps: ["a + b"],
};

it("đếm đúng hai cạnh, nhãn đi kèm, mốc 16 px và phần tràn dù chỉ 1 px", () => {
  const findings = phoneFindings(measurements);
  expect(findings.map((f: { snippet: string }) => f.snippet)).toEqual([
    "narrow", "short", "field - chữ 15.5 px", "article - 403 > 402 px", "a + b", "error",
  ]);
  expect(findings.every((f: { severity: string }) => f.severity === "error")).toBe(true);
});

it("giới hạn loại lỗi theo scope", () => {
  const rules = (scope: string) => phoneFindings(measurements, scope).map((f: { antipattern: string }) => f.antipattern);
  expect(rules("type")).toEqual(["phone-font"]);
  expect(rules("layout")).toEqual(["phone-touch", "phone-touch", "phone-width", "phone-overlap"]);
});
