import { afterEach, describe, expect, it } from "vitest";
import { mkdir, mkdtemp, rm, utimes, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { dropInDays, hasChosen, idleDays, isOld } from "./mockup-cleanup";
import { discardTasks, listCleanup } from "./mockup-cleanup-store";

const DAY = 86_400_000;
const NOW = 1_800_000_000_000;
const task = (age: number, over: Record<string, unknown> = {}) => ({
  name: "Việc (1-11)",
  done: true,
  latestMtimeMs: NOW - age * DAY,
  files: [{ name: "laptop-01-a.png", approved: false }],
  ...over,
});

describe("tuổi việc và hạn tự bỏ", () => {
  it("ẩn từ ngày thứ 15", () => {
    expect(isOld(task(14.9), NOW)).toBe(false);
    expect(isOld(task(15), NOW)).toBe(true);
  });
  it("tính từ lúc vào Completed nếu muộn hơn file", () => {
    expect(idleDays(task(90, { enteredMs: NOW - 2 * DAY }), NOW)).toBe(2);
  });
  it("chỉ việc chưa từng chọn trong Completed mới đếm ngược", () => {
    expect(dropInDays(task(20), NOW)).toBe(10);
    expect(dropInDays(task(45), NOW)).toBe(0);
    expect(dropInDays(task(20, { done: false }), NOW)).toBeNull();
    expect(dropInDays(task(20, { name: "_Selected-Việc" }), NOW)).toBeNull();
    expect(dropInDays(task(20, { files: [{ name: "_Selected-laptop-01-a.png", approved: true }] }), NOW)).toBeNull();
    expect(dropInDays(task(20, { files: [{ name: "laptop-02-App thật.png", approved: false }] }), NOW)).toBeNull();
    expect(hasChosen(task(1))).toBe(false);
  });
});

describe("danh sách dọn và lệnh bỏ", () => {
  let tmp = "";
  afterEach(async () => {
    delete process.env.UI_LAB_GAC;
    if (tmp) await rm(tmp, { recursive: true, force: true });
  });

  async function lab() {
    tmp = await mkdtemp(path.join(os.tmpdir(), "clean-"));
    const make = async (rel: string, age: number) => {
      const file = path.join(tmp, rel);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, "1234");
      const t = new Date(Date.now() - age * DAY);
      await utimes(file, t, t);
    };
    await make("Completed/Notes/Cũ (1-11)/laptop-01-a.png", 20);
    await make("Completed/Notes/Cũ (1-11)/sub/_Selected-b.png", 20);
    await make("Completed/Notes/Mới (1-12)/laptop-01-a.png", 1);
    await make("Notes/Đang làm (1-12)/laptop-01-a.png", 20);
    return { uiLabDir: tmp, studioDir: path.join(tmp, ".studio") };
  }

  it("chỉ liệt kê việc trong Completed từ 7 ngày, đếm cả thư mục con", async () => {
    const items = await listCleanup(await lab());
    expect(items.map((i) => [i.name, i.project, i.files, i.bytes, i.chosen, i.dropIn])).toEqual([
      ["Cũ (1-11)", "Notes", 2, 8, true, null],
    ]);
  });

  it("từ chối id không phải việc trong Completed, không gọi lệnh bỏ", async () => {
    const opts = await lab();
    process.env.UI_LAB_GAC = path.join(tmp, "không-có.py");
    await expect(discardTasks(["deadbeefdeadbeef"], opts)).rejects.toThrow(/không còn trong Completed/);
  });
});
