import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkTask, declarationProblems, idsForFile, loadCatalog, parseDeclaration, versionOf } from "./patterns.mjs";

const catalog = loadCatalog();
const two = ["laptop-01-So sánh - Menu.png", "laptop-02-App thật.png", "laptop-03-Bản 1.png", "_Selected-laptop-04-Bản 2.png"];
const p = (note, files = two) => declarationProblems(note, files, catalog);

test("thiếu khai thì báo từng bản và nói cách sửa", () => {
  const out = p("# Việc");
  assert.equal(out.length, 2);
  assert.match(out[0], /Mẫu đã dùng - Bản 1: <id, id>/);
});
test("hai bản khác nhóm thì đạt, nhận dấu ` và đậm", () => {
  assert.deepEqual(p("- **Mẫu đã dùng - Bản 1:** `bottom-sheet`\n- Mẫu đã dùng - Bản 2: `accordion`, `tree-view`"), []);
});
test("hai bản cùng nhóm bị chặn, trừ khi nói rõ cách làm khác", () => {
  const same = "Mẫu đã dùng - Bản 1: bottom-sheet\nMẫu đã dùng - Bản 2: popover";
  assert.match(p(same)[0], /cùng nhóm mẫu/);
  assert.match(p(same + "\nCách làm khác - Bản 2: đẹp hơn")[0], /cùng nhóm mẫu/);
  assert.deepEqual(p(same + "\nCách làm khác - Bản 2: sửa ngay trên dòng, không mở lớp nào"), []);
});
test("dùng chung một mẫu thì chưa gọi là khác hẳn", () => {
  assert.match(p("Mẫu đã dùng - Bản 1: bottom-sheet, accordion\nMẫu đã dùng - Bản 2: accordion, tree-view")[0], /cùng nhóm/);
});
test("không dùng mẫu phải có lý do thật; id bịa bị chặn", () => {
  assert.match(p("Mẫu đã dùng: không", ["phone-01-Nút.png"])[0], /lý do/);
  assert.deepEqual(p("Mẫu đã dùng: không - catalog chưa có mẫu danh hiệu điểm", ["phone-01-Nút.png"]), []);
  assert.match(p("Mẫu đã dùng: super-sheet", ["phone-01-Nút.png"])[0], /super-sheet/);
});
test("một bản không bị áp luật khác hẳn", () => {
  assert.deepEqual(p("Mẫu đã dùng: popover", ["laptop-01-Bản 1.png"]), []);
});
test("lượt duyệt chỉ nối đúng bản được bấm", () => {
  const d = parseDeclaration("Mẫu đã dùng - Bản 1: popover\nMẫu đã dùng - Bản 2: accordion");
  assert.deepEqual(idsForFile(d, "_Selected-laptop-04-Bản 2.png"), ["accordion"]);
  assert.deepEqual(idsForFile(d, "laptop-01-So sánh - Menu.png"), []);
  assert.deepEqual(idsForFile(d, "", { wholeTask: true }), ["popover", "accordion"]);
  assert.deepEqual(idsForFile(parseDeclaration("Mẫu đã dùng: popover"), "phone-02-Nút.png"), ["popover"]);
  assert.equal(versionOf("laptop-13-Bản 12.png"), "Bản 12");
});
test("đọc thư mục thật; ghi chú của việc khác không tính", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "patterns-"));
  try {
    const task = path.join(dir, "lab", "Menu 1 (25-12)"), docs = path.join(dir, "docs");
    mkdirSync(task, { recursive: true }); mkdirSync(docs);
    writeFileSync(path.join(task, "laptop-01-Menu.png"), "x");
    writeFileSync(path.join(docs, "a.md"), "UI Lab: Menu 1 (25-1)\nMẫu đã dùng: popover");
    assert.match(checkTask(task, [docs], catalog)[0], /không có ghi chú/);
    writeFileSync(path.join(docs, "b.md"), "UI Lab: Menu 1 (25-12)\nMẫu đã dùng: popover");
    assert.deepEqual(checkTask(task, [docs], catalog), []);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("check reports missing notes even when installed in a path with spaces", async () => {
  const { copyFileSync } = await import("node:fs");
  const { spawnSync } = await import("node:child_process");
  const dir = mkdtempSync(path.join(os.tmpdir(), "catalog check "));
  try {
    for (const file of ["patterns.mjs", "catalog.json"]) {
      copyFileSync(new URL(file, import.meta.url), path.join(dir, file));
    }
    const run = spawnSync(process.execPath, [path.join(dir, "patterns.mjs"), "check", dir], {encoding: "utf8"});
    assert.equal(run.status, 1);
    assert.match(run.stdout, /docs\/mockups/);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});
