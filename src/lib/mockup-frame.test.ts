import { describe, expect, it } from "vitest";
import { FRAME_SIZES, defaultFrameChoice, fitScreen } from "./mockup-frame";

describe("khung xem mockup giữ đúng cỡ máy", () => {
  it("cỡ mặc định theo thiết bị của file", () => {
    expect(defaultFrameChoice("phone")).toEqual({ device: "phone", size: "402x874" });
    expect(defaultFrameChoice("ipad")).toEqual({ device: "ipad", size: "810x1080" });
    expect(defaultFrameChoice("laptop")).toEqual({ device: "laptop", size: "1280x800" });
    expect(defaultFrameChoice("other")).toEqual({ device: "laptop", size: "1280x800" });
    expect(FRAME_SIZES.laptop.map((s) => s.value)).toContain("1920x950");
  });

  it("vừa khung: viewport giữ nguyên, chỉ thu bằng scale", () => {
    const r = fitScreen({ w: 900, h: 600 }, "402x874", "phone", false);
    expect([r.width, r.height]).toEqual([402, 874]);
    expect(r.scale).toBeCloseTo(600 / (874 + 12), 5);
    expect(r.outerHeight * r.scale).toBeLessThanOrEqual(600.001);
  });

  it("không phóng quá 100% khi khung rộng", () => {
    expect(fitScreen({ w: 3000, h: 2000 }, "1280x800", "laptop", false).scale).toBe(1);
  });

  it("100% giữ scale 1 dù khung nhỏ", () => {
    expect(fitScreen({ w: 300, h: 300 }, "810x1080", "ipad", true)).toMatchObject({ width: 810, height: 1080, scale: 1, pad: 9 });
  });
});
