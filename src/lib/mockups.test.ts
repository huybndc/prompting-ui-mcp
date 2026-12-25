import { afterEach, describe, expect, it } from "vitest";
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { htmlStageIds, inferProjectName, rememberRecent } from "./mockups";
import {
  addSelectedPrefix,
  buildMockupFileHeaders,
  computeTaskStatus,
  hasDevicePrefix,
  isPathInsideRoot,
  normalizeVi,
  parseMockupFilename,
  parseMockupQuestions,
  removeSelectedPrefix,
  resolveReviewKeyAction,
  sameFilenameNfc,
  sortMockupFiles,
} from "./mockups";
import {
  addMockupChangeRequest,
  readMockupAuthConfig,
  readMockupFileBuffer,
  removeMockupChangeRequest,
  renameMockupFileApproval,
  saveMockupAnswer,
  scanUiLab,
} from "./mockups-store";

const tempDirs: string[] = [];

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await rm(dir, { recursive: true, force: true });
  }
});

describe("mockups pure helpers", () => {
  it("keeps the base name order and file codes when approval changes a filename", () => {
    const order = (names: string[]) => sortMockupFiles(
      names.map(name => ({ name, device: parseMockupFilename(name).device })),
    ).map(({ name }) => {
      const { baseName, code } = parseMockupFilename(name);
      return [baseName, code];
    });
    const files = ["a.png", "b.gif", "c.html", "phone-01-a.png", "phone-01-b.png"];
    expect(order(files.map((name, i) => i === 2 || i === 4 ? addSelectedPrefix(name) : name))).toEqual(order(files));
  });

  it("parses device-NN filenames, _Selected- prefix, and classifies non-standard files as other", () => {
    const a = parseMockupFilename("laptop-02-bản phương án B.png");
    expect(a.approved).toBe(false);
    expect(a.device).toBe("laptop");
    expect(a.code).toBe("laptop-02");
    expect(a.type).toBe("png");
    expect(hasDevicePrefix("laptop-02-bản phương án B.png")).toBe(true);

    const b = parseMockupFilename("_Selected-phone-06-điện thoại.gif");
    expect(b.approved).toBe(true);
    expect(b.device).toBe("phone");
    expect(b.code).toBe("phone-06");
    expect(b.type).toBe("gif");

    const c = parseMockupFilename("random-note-shot.png");
    expect(c.device).toBe("other");
    expect(hasDevicePrefix("random-note-shot.png")).toBe(false);

    expect(parseMockupFilename("readme.md").type).toBeNull();
  });

  it("handles NFC/NFD Vietnamese filenames without mutating raw bytes", () => {
    const nfd = "laptop-01-a\u0301nh.png";
    const nfc = "laptop-01-\u00e1nh.png";
    expect(nfd).not.toBe(nfc);
    expect(sameFilenameNfc(nfd, nfc)).toBe(true);
    const added = addSelectedPrefix(nfd);
    expect(added).toBe(`_Selected-${nfd}`);
    expect(removeSelectedPrefix(added)).toBe(nfd);
    expect(normalizeVi("Duyệt Đã xong")).toBe("duyet da xong");
  });

  it("computes task status and resets change -> wait when agent updates a file later", () => {
    const t0 = Date.parse("2026-11-27T10:00:00Z");
    const reqAt = "2026-11-27T10:05:00Z";

    expect(
      computeTaskStatus({
        done: false,
        files: [{ approved: false, mtimeMs: t0, name: "laptop-01.png" }],
        requests: [],
      }).status,
    ).toBe("wait");

    expect(
      computeTaskStatus({
        done: false,
        files: [{ approved: true, mtimeMs: t0, name: "_Selected-laptop-01.png" }],
        requests: [],
      }).status,
    ).toBe("ok");

    expect(
      computeTaskStatus({
        done: false,
        files: [{ approved: false, mtimeMs: t0, name: "laptop-01.png" }],
        requests: [{ id: "r1", scope: "task", text: "Sửa chữ", who: "User", via: "loopback", at: reqAt }],
      }).status,
    ).toBe("change");

    // Agent adds/updates a file strictly after the change request -> back to "wait"
    expect(
      computeTaskStatus({
        done: false,
        files: [{ approved: false, mtimeMs: Date.parse("2026-11-27T10:06:00Z"), name: "laptop-02.png" }],
        requests: [{ id: "r1", scope: "task", text: "Sửa chữ", who: "User", via: "loopback", at: reqAt }],
      }).status,
    ).toBe("wait");

    expect(
      computeTaskStatus({
        done: true,
        files: [{ approved: false, mtimeMs: t0, name: "laptop-01.png" }],
        requests: [{ id: "r1", scope: "task", text: "Sửa", who: "User", via: "loopback", at: reqAt }],
      }).status,
    ).toBe("done");
  });

  it("parses ## Chờ bạn chọn questions with recommended choices and free-text fallback", () => {
    const md = `# Mockup
## Chờ bạn chọn
1. Vị trí nút ở Forge: A (không tốn chiều cao) hay **B (đề xuất: thấy rõ nháp đã giữ)**.
2. Câu mở không có hai lựa chọn rõ ràng.
## Ghi chú khác
1. Không phải câu hỏi
`;
    const qs = parseMockupQuestions(md);
    expect(qs).toHaveLength(2);
    expect(qs[0].title).toBe("Vị trí nút ở Forge");
    expect(qs[0].freeText).toBe(false);
    expect(qs[0].options).toHaveLength(2);
    expect(qs[0].options[0].recommended).toBe(false);
    expect(qs[0].options[1].recommended).toBe(true);
    expect(qs[1].freeText).toBe(true);
  });

  it("enforces strict root containment in isPathInsideRoot", () => {
    expect(isPathInsideRoot("/tmp/uilab", "/tmp/uilab/task/laptop-01.png")).toBe(true);
    expect(isPathInsideRoot("/tmp/uilab", "/tmp/uilab")).toBe(false);
    expect(isPathInsideRoot("/tmp/uilab", "/tmp/uilab-evil/laptop-01.png")).toBe(false);
    expect(isPathInsideRoot("/tmp/uilab", "/tmp/uilab/../etc/passwd")).toBe(false);
    expect(isPathInsideRoot("/tmp/uilab", "/etc/passwd")).toBe(false);
  });

  it("builds sandboxed CSP for HTML allowing external HTTPS libraries while blocking API calls", () => {
    const headers = buildMockupFileHeaders("html");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    const csp = headers["content-security-policy"];
    expect(csp).toContain("sandbox allow-scripts");
    expect(csp).not.toContain("allow-same-origin");
    expect(csp).toContain("connect-src 'none'");
    expect(csp).toContain("form-action 'none'");
    expect(csp).toContain("script-src 'unsafe-inline' 'unsafe-eval' https:");
    expect(headers["cache-control"]).toBe("private, no-cache");
  });

  it("resolves keyboard shortcuts and ignores them while typing or when Ctrl+K modal is open", () => {
    const base = {
      key: "d",
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      isEditableTarget: false,
      isButtonTarget: false,
      externalModalOpen: false,
      composeOpen: false,
      zoomOpen: false,
    };
    expect(resolveReviewKeyAction(base)).toBe("approve");
    expect(resolveReviewKeyAction({ ...base, isEditableTarget: true })).toBeNull();
    expect(resolveReviewKeyAction({ ...base, externalModalOpen: true })).toBeNull();
    expect(resolveReviewKeyAction({ ...base, key: "Enter", metaKey: true, isEditableTarget: true, composeOpen: true })).toBe(
      "send-change",
    );
    expect(resolveReviewKeyAction({ ...base, key: "Enter", ctrlKey: true, isEditableTarget: false, composeOpen: true })).toBe(
      "send-change",
    );
    expect(resolveReviewKeyAction({ ...base, key: " ", isButtonTarget: true })).toBeNull();
    expect(resolveReviewKeyAction({ ...base, key: " ", isButtonTarget: false })).toBe("toggle-zoom");
  });
});

describe("mockups-store on temporary UI Lab & .studio directories", () => {
  it("reads .studio/mockup-auth.json and denies by default when missing", async () => {
    const studioDir = await makeTempDir("studio-auth-");
    const empty = await readMockupAuthConfig(studioDir);
    expect(empty.configured).toBe(false);
    expect(empty.approvers).toEqual([]);

    await writeFile(
      path.join(studioDir, "mockup-auth.json"),
      JSON.stringify({ approvers: ["User@example.com"], allowedHosts: ["box.example.com"] }),
    );
    const loaded = await readMockupAuthConfig(studioDir);
    expect(loaded.configured).toBe(true);
    expect(loaded.approvers).toEqual(["user@example.com"]);
    expect(loaded.allowedHosts).toEqual(["box.example.com"]);
  });

  it("scans legacy tasks and nested features while blocking symlinks and path escapes", async () => {
    const uiLab = await makeTempDir("uilab-scan-");
    const studioDir = await makeTempDir("studio-scan-");
    const outsideDir = await makeTempDir("outside-secret-");
    const secretFile = path.join(outsideDir, "laptop-99-secret.png");
    await writeFile(secretFile, "SECRET");

    // 1. Valid open task with a PNG, an HTML, a non-device-NN PNG, a disallowed .md, and a symlink escape
    const taskDir = path.join(uiLab, "Việc thử (27-11)");
    await mkdir(taskDir, { recursive: true });
    await writeFile(path.join(taskDir, "laptop-01-chính.png"), "PNG1");
    await writeFile(path.join(taskDir, "laptop-00-tương tác.html"), "<h1>Hi</h1>");
    await writeFile(path.join(taskDir, "extra-shot.png"), "PNG2");
    await writeFile(path.join(taskDir, "notes.md"), "should be ignored");
    await symlink(secretFile, path.join(taskDir, "laptop-09-symlink.png"));

    // A loose project image must not hide its children. At feature depth random.png is now a mockup.
    const strangeDir = path.join(uiLab, "AIDT");
    await mkdir(path.join(strangeDir, "screenshots"), { recursive: true });
    await writeFile(path.join(strangeDir, "logo.png"), "LOGO");
    await writeFile(path.join(strangeDir, "screenshots", "random.png"), "PNG");
    await mkdir(path.join(strangeDir, "docs"));
    await writeFile(path.join(strangeDir, "docs", "notes.md"), "ignored");
    await symlink(outsideDir, path.join(strangeDir, "linked"));

    // 3. Symlinked directory pointing outside -> must be skipped
    await symlink(outsideDir, path.join(uiLab, "EscapedLink"));

    // 4. Nested group folder (like Notes)
    const groupChild = path.join(uiLab, "Notes - nhóm", "Màn con (27-11)");
    await mkdir(groupChild, { recursive: true });
    await writeFile(path.join(groupChild, "phone-01-gọn.png"), "PHONE");

    // 5. Completed task
    const doneDir = path.join(uiLab, "Completed", "Đã xong (26-11)");
    await mkdir(doneDir, { recursive: true });
    await writeFile(path.join(doneDir, "_Selected-laptop-01-ok.png"), "DONE");

    const scan = await scanUiLab({ uiLabDir: uiLab, studioDir, skipDocs: true });
    expect(scan.openTasks.map((t) => t.name).sort()).toEqual(["Màn con (27-11)", "Việc thử (27-11)", "screenshots"]);
    expect(scan.openTasks.find(t => t.name === "screenshots")?.files.map(f => f.name)).toEqual(["random.png"]);
    expect(scan.doneTasks.map((t) => t.name)).toEqual(["Đã xong (26-11)"]);

    const mainTask = scan.openTasks.find((t) => t.name === "Việc thử (27-11)")!;
    // Must contain laptop-00, laptop-01, extra-shot — NOT notes.md, NOT symlink!
    expect(mainTask.files.map((f) => f.displayName)).toEqual([
      "laptop-00-tương tác.html",
      "laptop-01-chính.png",
      "extra-shot.png",
    ]);
    expect(mainTask.files[2].device).toBe("other");

    const groupTask = scan.openTasks.find((t) => t.name === "Màn con (27-11)")!;
    expect(groupTask.group).toBe("Notes - nhóm");

    // Traversal IDs must be rejected
    expect(await readMockupFileBuffer({ fileId: "../../../etc/passwd", uiLabDir: uiLab, studioDir })).toBeNull();
    const validRead = await readMockupFileBuffer({ fileId: mainTask.files[1].id, uiLabDir: uiLab, studioDir });
    expect(validRead?.buffer.toString()).toBe("PNG1");
  });

  it("uses the same depth and hidden directory rules for open tasks, Completed and its fast count", async () => {
    const opts = { uiLabDir: await makeTempDir("lab-depth-"), studioDir: await makeTempDir("studio-depth-"), skipDocs: true };
    for (const root of [opts.uiLabDir, path.join(opts.uiLabDir, "Completed")]) {
      for (const rel of [
        "App/logo.png", "App/Landing/home.png", "App/Animation/demo.gif", "App/Preview/page.html",
        "App/Notes/readme.md", "App/Deep/Child/home.png", "Loose/other.html", "Legacy/phone-01.png",
        ".hidden/phone-01.png", "_old/phone-01.png", "App/.cache/phone-01.png", "App/_old/phone-01.png",
      ]) {
        const file = path.join(root, rel);
        await mkdir(path.dirname(file), { recursive: true });
        await writeFile(file, "mockup");
      }
    }
    const full = await scanUiLab(opts);
    const fast = await scanUiLab({ ...opts, openOnly: true });
    for (const tasks of [full.openTasks, full.doneTasks, fast.openTasks]) {
      expect(tasks.map(t => t.name).sort()).toEqual(["Animation", "Landing", "Legacy", "Preview"]);
    }
    expect(fast.doneCount).toBe(full.doneTasks.length);
    expect(fast.doneTasks).toEqual([]);
  });

  it("keeps the folder and the declared patterns inside the review, so moving the folder loses nothing", async () => {
    const lab = await makeTempDir("lab-evidence-"), studioDir = await makeTempDir("studio-evidence-"), repo = await makeTempDir("repo-evidence-");
    const folder = "Menu 1 - Lệnh (25-12)";
    await mkdir(path.join(lab, "Assistant", folder), { recursive: true });
    for (const n of ["laptop-03-Bản 1.png", "laptop-04-Bản 2.png"]) await writeFile(path.join(lab, "Assistant", folder, n), "x");
    await mkdir(path.join(repo, "docs", "mockups"), { recursive: true });
    await writeFile(path.join(repo, "docs", "mockups", "a.md"), `# ${folder}\nMẫu đã dùng - Bản 1: popover\nMẫu đã dùng - Bản 2: accordion\n`);
    const old = process.env.MOCKUP_DOC_ROOTS;
    process.env.MOCKUP_DOC_ROOTS = repo;
    try {
      const opts = { uiLabDir: lab, studioDir }, actor = { who: "User", via: "loopback" as const };
      const task = (await scanUiLab(opts)).openTasks[0];
      const file = task.files.find((f) => f.name.includes("Bản 2"))!;
      expect((await renameMockupFileApproval({ ...opts, fileId: file.id, approve: true, expectedName: file.name, actor })).ok).toBe(true);
      await addMockupChangeRequest({ ...opts, taskId: task.id, scope: "task", text: "gọn hơn", actor });
      const log = JSON.parse(await readFile(path.join(studioDir, "reviews.json"), "utf8")).tasks[task.id].log;
      expect(log[1]).toMatchObject({ what: "duyệt laptop-04", folder: `Assistant/${folder}`, specimenIds: ["accordion"] });
      expect(log[0]).toMatchObject({ what: "yêu cầu sửa cả việc", specimenIds: ["popover", "accordion"] });
    } finally {
      if (old === undefined) delete process.env.MOCKUP_DOC_ROOTS; else process.env.MOCKUP_DOC_ROOTS = old;
    }
  });

  async function approveDashboardV2() {
    const opts = { uiLabDir: await makeTempDir("lab-order-"), studioDir: await makeTempDir("studio-order-"), skipDocs: true };
    const dir = path.join(opts.uiLabDir, "App", "Dashboard");
    await mkdir(dir, { recursive: true });
    const names = ["dashboard-home-v1.png", "dashboard-home-v2.png"];
    for (const name of names) await writeFile(path.join(dir, name), name);
    const before = (await scanUiLab(opts)).openTasks[0];
    expect(before?.files.map(f => f.name)).toEqual(names);
    const curFile = before.files[1];
    const result = await renameMockupFileApproval({
      ...opts, fileId: curFile.id, expectedName: names[1], approve: true,
      actor: { who: "test", via: "loopback" },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.error);
    return { opts, names, before, curFile, result };
  }

  it("approves the second loose file with a shared 14-character prefix without changing order or codes", async () => {
    const { opts, names, before, curFile, result } = await approveDashboardV2();
    expect(curFile.code).not.toBe(before.files[0].code);
    expect(result.file.code).toBe(curFile.code);
    expect(result.task.log[0].what).toContain(curFile.code);
    const after = (await scanUiLab(opts)).openTasks[0];
    expect(after.files.map(f => f.name)).toEqual([names[0], addSelectedPrefix(names[1])]);
    expect(after.files.map(f => f.code)).toEqual(before.files.map(f => f.code));
    expect(after.files.map(f => f.approved)).toEqual([false, true]);
  });

  it("keeps the review tab's code lookup on v2 after a rename", async () => {
    const { curFile, result, names } = await approveDashboardV2();
    const updated = result.task;
    const sameFile = updated.files.find(f => f.code === curFile.code);
    expect(sameFile?.name).toBe(addSelectedPrefix(names[1]));
    expect(sameFile?.id).toBe(result.file.id);
  });

  it("distinguishes identical stems across formats without changing device or unrelated short codes", async () => {
    const opts = { uiLabDir: await makeTempDir("lab-stems-"), studioDir: await makeTempDir("studio-stems-"), skipDocs: true };
    const dir = path.join(opts.uiLabDir, "App", "Home");
    await mkdir(dir, { recursive: true });
    for (const name of ["home.png", "home.gif", "home.html", "home-2.png", "phone-01-home.png", "overview-long-title.png"]) {
      await writeFile(path.join(dir, name), name);
    }
    const { files } = (await scanUiLab(opts)).openTasks[0];
    expect(new Set(files.map(f => f.code)).size).toBe(files.length);
    expect(files.find(f => f.device === "phone")?.code).toBe("phone-01");
    expect(files.find(f => f.name === "home-2.png")?.code).toBe("home-2");
    expect(files.find(f => f.name === "overview-long-title.png")?.code).toBe("overview-long-");
  });

  it("renames _Selected- safely on temp dir: handles NFD/NFC, 409 conflicts, existing target, and Completed read-only", async () => {
    const uiLab = await makeTempDir("uilab-rename-");
    const studioDir = await makeTempDir("studio-rename-");
    const actor = { who: "User", via: "loopback" as const };

    const taskDir = path.join(uiLab, "Đổi tên thử (27-11)");
    await mkdir(taskDir, { recursive: true });
    // Create file with NFD Vietnamese characters
    const nfdName = "laptop-01-ba\u0309n a.png";
    const nfcName = nfdName.normalize("NFC");
    await writeFile(path.join(taskDir, nfdName), "IMG-A");
    await writeFile(path.join(taskDir, "laptop-02-trùng.png"), "IMG-B");
    await writeFile(path.join(taskDir, "_Selected-laptop-02-trùng.png"), "IMG-B-EXISTING");

    const doneDir = path.join(uiLab, "Completed", "Xong rồi (26-11)");
    await mkdir(doneDir, { recursive: true });
    await writeFile(path.join(doneDir, "laptop-01-xong.png"), "DONE");

    const scan1 = await scanUiLab({ uiLabDir: uiLab, studioDir, skipDocs: true });
    const openTask = scan1.openTasks[0];
    const fileA = openTask.files.find((f) => f.code === "laptop-01")!;
    const fileB = openTask.files.find((f) => f.name === "laptop-02-trùng.png")!;
    const doneFile = scan1.doneTasks[0].files[0];

    // 1. Rejects stale expectedName with 409
    const stale = await renameMockupFileApproval({
      fileId: fileA.id,
      approve: true,
      expectedName: "laptop-01-khác.png",
      actor,
      uiLabDir: uiLab,
      studioDir,
    });
    expect(stale.ok).toBe(false);
    if (!stale.ok) expect(stale.status).toBe(409);

    // 2. Rejects overwriting existing destination with 409
    const collision = await renameMockupFileApproval({
      fileId: fileB.id,
      approve: true,
      expectedName: fileB.name,
      actor,
      uiLabDir: uiLab,
      studioDir,
    });
    expect(collision.ok).toBe(false);
    if (!collision.ok) {
      expect(collision.status).toBe(409);
      expect(collision.code).toBe("target_exists");
    }

    // 3. Rejects renaming in Completed with 403
    const ro = await renameMockupFileApproval({
      fileId: doneFile.id,
      approve: true,
      expectedName: doneFile.name,
      actor,
      uiLabDir: uiLab,
      studioDir,
    });
    expect(ro.ok).toBe(false);
    if (!ro.ok) expect(ro.status).toBe(403);

    // 4. Approves NFD file using NFC expectedName and preserves original raw bytes on disk
    const approved = await renameMockupFileApproval({
      fileId: fileA.id,
      approve: true,
      expectedName: nfcName,
      actor,
      uiLabDir: uiLab,
      studioDir,
    });
    expect(approved.ok).toBe(true);
    if (approved.ok) {
      expect(approved.file.approved).toBe(true);
      expect(approved.file.name).toBe(`_Selected-${nfdName}`);
      const onDisk = await readdir(taskDir);
      expect(onDisk).toContain(`_Selected-${nfdName}`);

      // 5. Unapproves (Undo) back to original NFD name
      const undone = await renameMockupFileApproval({
        fileId: approved.file.id,
        approve: false,
        expectedName: `_Selected-${nfcName}`,
        actor,
        uiLabDir: uiLab,
        studioDir,
      });
      expect(undone.ok).toBe(true);
      if (undone.ok) {
        expect(undone.file.approved).toBe(false);
        expect(undone.file.name).toBe(nfdName);
      }
    }

    // 6. Change request + undo + question answer persist in temp .studio/reviews.json only
    const reqRes = await addMockupChangeRequest({
      taskId: openTask.id,
      scope: "file",
      fileName: nfcName,
      text: "Tăng cỡ chữ phụ",
      actor,
      uiLabDir: uiLab,
      studioDir,
    });
    expect(reqRes.ok).toBe(true);
    if (reqRes.ok) {
      expect(reqRes.task.status).toBe("change");
      const undoReq = await removeMockupChangeRequest({
        taskId: openTask.id,
        requestId: reqRes.request.id,
        uiLabDir: uiLab,
        studioDir,
      });
      expect(undoReq.ok).toBe(true);
      if (undoReq.ok) expect(undoReq.task.requests).toHaveLength(0);
    }

    const ansRes = await saveMockupAnswer({
      taskId: openTask.id,
      questionId: "q-1",
      optionIndex: 1,
      actor,
      uiLabDir: uiLab,
      studioDir,
    });
    expect(ansRes.ok).toBe(true);
  });

  it("approving an .html mockup adds _Selected- to every mockup file in the folder, skips already-selected files, logs each file, and unapproving .html keeps images approved", async () => {
    const uiLab = await makeTempDir("uilab-html-approve-");
    const studioDir = await makeTempDir("studio-html-approve-");
    const outsideDir = await makeTempDir("outside-html-");
    const actor = { who: "User", via: "loopback" as const };

    const taskDir = path.join(uiLab, "Duyệt HTML cả thư mục (27-11)");
    await mkdir(taskDir, { recursive: true });
    const nfdImg = "laptop-01-ba\u0309n chính.png";
    await writeFile(path.join(taskDir, "laptop-00-demo.html"), "<h1>Demo</h1>");
    await writeFile(path.join(taskDir, nfdImg), "PNG1");
    await writeFile(path.join(taskDir, "_Selected-ipad-02-đã duyệt.png"), "PNG2");
    await writeFile(path.join(taskDir, "phone-03-luồng.gif"), "GIF3");
    await writeFile(path.join(taskDir, "extra-shot.png"), "PNG4");
    await writeFile(path.join(taskDir, "notes.md"), "ignore me");
    const secretFile = path.join(outsideDir, "laptop-99-secret.png");
    await writeFile(secretFile, "SECRET");
    await symlink(secretFile, path.join(taskDir, "laptop-09-link.png"));

    const scan1 = await scanUiLab({ uiLabDir: uiLab, studioDir, skipDocs: true });
    const task = scan1.openTasks[0];
    const htmlFile = task.files.find((f) => f.type === "html")!;

    // 1. Approve .html -> renames .html and all unapproved mockup files in folder
    const approved = await renameMockupFileApproval({
      fileId: htmlFile.id,
      approve: true,
      expectedName: htmlFile.name,
      actor,
      uiLabDir: uiLab,
      studioDir,
    });
    expect(approved.ok).toBe(true);
    if (!approved.ok) return;

    expect(approved.file.name).toBe("_Selected-laptop-00-demo.html");
    expect(approved.file.approved).toBe(true);
    expect(approved.task.files.every((f) => f.approved)).toBe(true);
    expect(approved.renamedFiles).toHaveLength(4);

    const diskAfterApprove = (await readdir(taskDir)).sort();
    expect(diskAfterApprove).toEqual(
      [
        "_Selected-laptop-00-demo.html",
        `_Selected-${nfdImg}`,
        "_Selected-ipad-02-đã duyệt.png",
        "_Selected-phone-03-luồng.gif",
        "_Selected-extra-shot.png",
        "notes.md",
        "laptop-09-link.png",
      ].sort(),
    );

    // Log file must contain 1 mockup_approve line per renamed file (and NOT for already-selected ipad-02)
    const logLines1 = (await readFile(path.join(studioDir, "log.jsonl"), "utf8"))
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(logLines1).toHaveLength(4);
    expect(logLines1.every((l) => l.op === "mockup_approve" && l.ok === true && l.taskId === task.id && l.by === "User")).toBe(
      true,
    );
    expect(logLines1.map((l) => l.from).sort()).toEqual(
      ["extra-shot.png", "laptop-00-demo.html", nfdImg.normalize("NFC"), "phone-03-luồng.gif"].sort(),
    );
    expect(logLines1.map((l) => l.to).sort()).toEqual(
      [
        "_Selected-extra-shot.png",
        "_Selected-laptop-00-demo.html",
        `_Selected-${nfdImg.normalize("NFC")}`,
        "_Selected-phone-03-luồng.gif",
      ].sort(),
    );

    // 2. Unapprove .html -> ONLY removes _Selected- from .html, keeps all images approved
    const unapproved = await renameMockupFileApproval({
      fileId: approved.file.id,
      approve: false,
      expectedName: approved.file.name,
      actor,
      uiLabDir: uiLab,
      studioDir,
    });
    expect(unapproved.ok).toBe(true);
    if (!unapproved.ok) return;

    expect(unapproved.file.name).toBe("laptop-00-demo.html");
    expect(unapproved.file.approved).toBe(false);
    expect(unapproved.renamedFiles).toEqual([
      { from: "_Selected-laptop-00-demo.html", to: "laptop-00-demo.html" },
    ]);

    const diskAfterUnapprove = (await readdir(taskDir)).sort();
    expect(diskAfterUnapprove).toEqual(
      [
        "laptop-00-demo.html",
        `_Selected-${nfdImg}`,
        "_Selected-ipad-02-đã duyệt.png",
        "_Selected-phone-03-luồng.gif",
        "_Selected-extra-shot.png",
        "notes.md",
        "laptop-09-link.png",
      ].sort(),
    );

    const logLines2 = (await readFile(path.join(studioDir, "log.jsonl"), "utf8"))
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(logLines2).toHaveLength(5);
    expect(logLines2[4]).toMatchObject({
      op: "mockup_unapprove",
      ok: true,
      taskId: task.id,
      from: "_Selected-laptop-00-demo.html",
      to: "laptop-00-demo.html",
    });
  });

  it("approving a .png file only renames that file and does not touch sibling .html or other images", async () => {
    const uiLab = await makeTempDir("uilab-png-only-");
    const studioDir = await makeTempDir("studio-png-only-");
    const actor = { who: "User", via: "loopback" as const };

    const taskDir = path.join(uiLab, "Duyệt lẻ PNG (27-11)");
    await mkdir(taskDir, { recursive: true });
    await writeFile(path.join(taskDir, "laptop-00-demo.html"), "<h1>Demo</h1>");
    await writeFile(path.join(taskDir, "laptop-01-chính.png"), "PNG1");
    await writeFile(path.join(taskDir, "phone-02-nhỏ.png"), "PNG2");

    const scan1 = await scanUiLab({ uiLabDir: uiLab, studioDir, skipDocs: true });
    const pngFile = scan1.openTasks[0].files.find((f) => f.name === "laptop-01-chính.png")!;

    const res = await renameMockupFileApproval({
      fileId: pngFile.id,
      approve: true,
      expectedName: pngFile.name,
      actor,
      uiLabDir: uiLab,
      studioDir,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.renamedFiles).toEqual([{ from: "laptop-01-chính.png", to: "_Selected-laptop-01-chính.png" }]);

    const onDisk = (await readdir(taskDir)).sort();
    expect(onDisk).toEqual(["_Selected-laptop-01-chính.png", "laptop-00-demo.html", "phone-02-nhỏ.png"]);
  });

  it("returns 409 without partial renames if any sibling file collides with an existing _Selected- target", async () => {
    const uiLab = await makeTempDir("uilab-html-collision-");
    const studioDir = await makeTempDir("studio-html-collision-");
    const actor = { who: "User", via: "loopback" as const };

    const taskDir = path.join(uiLab, "Trùng tên đích (27-11)");
    await mkdir(taskDir, { recursive: true });
    await writeFile(path.join(taskDir, "laptop-00-demo.html"), "<h1>Demo</h1>");
    await writeFile(path.join(taskDir, "laptop-01-a.png"), "PNG1");
    await writeFile(path.join(taskDir, "laptop-02-trùng.png"), "PNG2-NEW");
    await writeFile(path.join(taskDir, "_Selected-laptop-02-trùng.png"), "PNG2-OLD");

    const scan1 = await scanUiLab({ uiLabDir: uiLab, studioDir, skipDocs: true });
    const htmlFile = scan1.openTasks[0].files.find((f) => f.type === "html")!;

    const res = await renameMockupFileApproval({
      fileId: htmlFile.id,
      approve: true,
      expectedName: htmlFile.name,
      actor,
      uiLabDir: uiLab,
      studioDir,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(409);
      expect(res.code).toBe("target_exists");
    }

    // Nothing should have been partially renamed
    const onDisk = (await readdir(taskDir)).sort();
    expect(onDisk).toEqual([
      "_Selected-laptop-02-trùng.png",
      "laptop-00-demo.html",
      "laptop-01-a.png",
      "laptop-02-trùng.png",
    ]);
  });
});

describe("inferProjectName (UI Lab chia theo dự án, 2026-11-30)", () => {
  it("lấy dự án từ thư mục cha", () => {
    expect(inferProjectName("Gọi tên (30-11)", "Assistant")).toBe("Assistant");
    expect(inferProjectName("Ứng dụng chuyến về VN (30-11)", "Examples")).toBe("Examples");
    expect(inferProjectName("Khung terminal (27-11)", "Desk", "/home/u/projects/Prompting/docs/mockups/a.md")).toBe("Desk");
  });
  it("không còn gọi Assistant là VoiceApp", () => {
    expect(inferProjectName("Nhân vật mới Assistant (28-11)", null)).toBe("Assistant");
    expect(inferProjectName("Việc (1-12)", null, "/home/u/projects/Assistant/docs/mockups/a.md")).toBe("Assistant");
  });
});

describe("HTML stages kept in the review tab", () => {
  it("keeps A loaded through A -> B -> A without moving it, and preloads the next file", () => {
    let recent = rememberRecent([], "A");
    let stages = htmlStageIds([], recent, "A", "B");
    expect(stages).toEqual(["A", "B"]);
    recent = rememberRecent(recent, "B");
    stages = htmlStageIds(stages, recent, "B", "C");
    expect(stages).toEqual(["A", "B", "C"]);
    recent = rememberRecent(recent, "A");
    stages = htmlStageIds(stages, recent, "A", "B");
    expect(stages).toEqual(["A", "B"]);
  });

  it("holds at most 4 frames and drops the least recently viewed", () => {
    let recent: string[] = [];
    let stages: string[] = [];
    for (const id of ["A", "B", "C", "D", "E"]) {
      recent = rememberRecent(recent, id);
      stages = htmlStageIds(stages, recent, id, null);
    }
    expect(recent).toEqual(["E", "D", "C", "B"]);
    expect(stages).toEqual(["B", "C", "D", "E"]);
    stages = htmlStageIds(stages, recent, null, "F");
    expect(stages).toHaveLength(4);
    expect(stages).toContain("F");
    expect(stages).not.toContain("B");
  });
});
