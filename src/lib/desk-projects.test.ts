import { describe, expect, it } from "vitest";
import { deskProjectLabel, deskProjectOptions, newDeskRequestId } from "./desk-projects";

describe("deskProjectOptions", () => {
  it("lists saved profiles first and each folder once", () => {
    const saved = [{ name: "Desk", path: "/home/u/projects/Desk_App", context: "x" }];
    const scanned = [
      { name: "task desk", path: "/home/u/projects/Desk_App" },
      { name: "VoiceApp", path: "/home/u/projects/VoiceApp" },
    ];
    expect(deskProjectOptions(saved, scanned)).toEqual([
      { name: "Desk", path: "/home/u/projects/Desk_App" },
      { name: "VoiceApp", path: "/home/u/projects/VoiceApp" },
    ]);
    expect(deskProjectOptions(saved, null)).toHaveLength(1);
  });

  it("shortens the home folder in labels", () => {
    expect(deskProjectLabel({ name: "VoiceApp", path: "/home/u/projects/VoiceApp" })).toBe("VoiceApp · ~/projects/VoiceApp");
  });

  it("makes request ids the session route accepts", () => {
    for (const random of [0, 0.5, 0.999999]) expect(newDeskRequestId(1, random)).toMatch(/^[A-Za-z0-9-]{8,64}$/);
  });
});
