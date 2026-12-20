import { expect, it } from "vitest";
import type { MockupFile } from "./mockups";
import { isComparison, replyRecipient, replyVariants } from "./mockup-reply";

const task = { name: "Khung thông báo (14-12)", project: "Desk", group: "Desk" };
const head = { id: "h", role: "head", title: "Điều phối", live: true, level: 1 };
const parent = { id: "p", title: "Phiên giao việc", live: true, level: 2, openedBy: { sessionId: "h" } };
const artist = { id: "w", title: "Desk - Vẽ khung thông báo", live: true, level: 3, openedBy: { sessionId: "p" } };

it("selects the direct opener, returning no prompt or extra session details", () => {
  expect(replyRecipient(task, [head, parent, artist])).toEqual({ id: "p", title: parent.title });
  expect(replyRecipient(task, [head, parent, { ...artist, title: "Vẽ", prompt: task.name }])?.id).toBe("p");
});

it("falls back to a single live head when the opener closes, ignoring review sessions", () => {
  expect(replyRecipient(task, [head, { ...parent, live: false }, artist])?.id).toBe("h");
  expect(replyRecipient(task, [head, { ...artist, role: "review" }, parent])?.id).toBe("h");
  expect(replyRecipient(task, [{ ...head, handedOffTo: "x" }, { ...parent, archived: true }, artist])).toBeNull();
});

it("handles an external conductor and refuses ambiguous or empty destinations", () => {
  const signed = { ...parent, openedBy: { sessionId: "external", name: "Điều phối ngoài" } };
  expect(replyRecipient(task, [signed])?.id).toBe("external");
  expect(replyRecipient(task, [head, { ...head, id: "h2" }])).toBeNull();
  expect(replyRecipient(task, [])).toBeNull();
});

it("does not frame a comparison as a portrait phone", () => {
  expect(isComparison("_Selected-phone-01-So sánh.png".normalize("NFD"))).toBe(true);
  expect(isComparison("phone-01.png", [1600, 800])).toBe(true);
  expect(isComparison("phone-02.png", [1600, 800])).toBe(false);
  expect(isComparison("phone-02-App thật.png", [1206, 789])).toBe(false);
  expect(isComparison("phone-03-Bản 1.png", [1206, 789])).toBe(false);
  expect(isComparison("phone-03.png", [402, 874])).toBe(false);
  expect(isComparison("laptop-02.png", [1600, 800])).toBe(false);
});

function variants(names: string[], hidden: string[] = []) {
  const file = (name: string) => ({ name, approved: name.startsWith("_Selected-") } as MockupFile);
  return replyVariants({ files: names.map(file), hiddenFiles: hidden.map(file) }).map(f => f?.name);
}

const revised = ["_Selected-phone-03-Bản đã chọn.png".normalize("NFD"), "phone-04-Bản sửa.html"];
const standard = ["phone-03-Bản 1.png", "phone-04-Bản 2.png"];

it("maps the revised pair by number, including hidden and selected files", () => {
  expect(variants([revised[1], "phone-05-Bản sửa.png"], [revised[0]])).toEqual(revised);
  expect(variants(["phone-03-Bản sửa.png", "phone-04-Bản đã chọn.png"])).toEqual([undefined, undefined]);
});

it("prefers standard names and refuses duplicate candidates", () => {
  const aliases = ["phone-03-Bản đã chọn.png", revised[1]];
  expect(variants([...aliases, ...standard])).toEqual(standard);
  expect(variants([...aliases, ...standard, "phone-04-Bản 2.html"])[1]).toBeUndefined();
  expect(variants([...aliases, "phone-04-Bản sửa.png"])[1]).toBeUndefined();
});

it("does not add another mark when a selected alias would be lost", () => {
  expect(variants([...standard, ...revised])[1]).toBeUndefined();
});

it("keeps legacy numbered variants with descriptions and rejects unrelated revision text", () => {
  const older = ["ipad-03-Bản 1 - Mở.png", "ipad-04-Bản 2 - Mở.png"];
  expect(variants(older)).toEqual(older);
  expect(variants(["ipad-03-Xem bản đã chọn.png", "ipad-04-Bản sửa khác.png"])).toEqual([undefined, undefined]);
});
