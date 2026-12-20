import { describe, expect, it } from "vitest";
import { dataUrlBytes, fitSize, isAcceptedImage } from "./forge-image-client";

describe("forge image client helpers", () => {
  it("shrinks only images whose long side is over the limit", () => {
    expect(fitSize(3200, 1800)).toEqual({ w: 1600, h: 900 });
    expect(fitSize(900, 2400)).toEqual({ w: 600, h: 1600 });
    expect(fitSize(800, 600)).toEqual({ w: 800, h: 600 });
  });

  it("counts decoded bytes of a data URL", () => {
    for (const s of ["a", "ab", "abc", "abcd"]) {
      expect(dataUrlBytes(`data:image/png;base64,${Buffer.from(s).toString("base64")}`)).toBe(s.length);
    }
  });

  it("accepts only the types the server keeps", () => {
    expect(isAcceptedImage({ type: "image/png" })).toBe(true);
    expect(isAcceptedImage({ type: "image/svg+xml" })).toBe(false);
    expect(isAcceptedImage({ type: "image/heic" })).toBe(false);
  });
});
