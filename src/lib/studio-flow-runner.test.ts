import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildFlowRunPlan, expandPlaceholderValue, findFlowSpec } from "./studio-flow-runner";
import { parseAppFlowFile, parsePatternReadme } from "./studio-flows";

describe("studio-flow-runner", () => {
  const flowsDir = path.join(process.cwd(), "docs", "flows");
  const patternsReadme = readFileSync(path.join(flowsDir, "patterns", "README.md"), "utf8");
  const nhapMaDoc = readFileSync(path.join(flowsDir, "patterns", "nhap-ma-bi-mat.md"), "utf8");
  const dangNhapDoc = readFileSync(path.join(flowsDir, "patterns", "dang-nhap.md"), "utf8");
  const patterns = parsePatternReadme(patternsReadme, {
    "nhap-ma-bi-mat": nhapMaDoc,
    "dang-nhap": dangNhapDoc,
  });
  const notesFlows = parseAppFlowFile(readFileSync(path.join(flowsDir, "notes.md"), "utf8"), "docs/flows/notes.md", patterns);
  const deskFlows = parseAppFlowFile(readFileSync(path.join(flowsDir, "desk.md"), "utf8"), "docs/flows/desk.md", patterns);
  const allFlows = [...notesFlows, ...deskFlows];

  it("expands safe placeholder values without keeping literal keys in git", () => {
    const expanded = expandPlaceholderValue("<AIza + 35 ký tự giả>");
    expect(expanded.startsWith("AIza")).toBe(true);
    expect(expanded).toHaveLength(39);
    expect(expandPlaceholderValue("abc123")).toBe("abc123");
  });

  it("finds flows by name, normalized spelling, id or pattern slug", () => {
    expect(findFlowSpec(allFlows, "Notes", "Nhập mã Gemini")?.name).toBe("Nhập mã Gemini");
    expect(findFlowSpec(allFlows, "notes", "nhap-ma-bi-mat")?.name).toBe("Nhập mã Gemini");
    expect(findFlowSpec(allFlows, "Desk", "dang-nhap")?.name).toBe("Đăng nhập");
    expect(findFlowSpec(allFlows, "Desk", "Không tồn tại")).toBeUndefined();
  });

  it("compiles all 7 Notes Nhập mã Gemini branches with mocks and explicit Saved steps", () => {
    const flow = findFlowSpec(allFlows, "Notes", "Nhập mã Gemini")!;
    const plan = buildFlowRunPlan(flow, { devices: ["iphone", "ipad"] });

    expect(plan.url).toBe("http://localhost:5173/");
    expect(plan.devices).toEqual(["iphone", "ipad"]);
    expect(plan.branches).toHaveLength(7);
    expect(plan.branches.every((b) => !b.skipped)).toBe(true);

    // Branch 03: Đang kiểm -> mock delay 10000
    expect(plan.branches[2].steps[0]).toMatchObject({
      mock: "generativelanguage.googleapis.com",
      status: 200,
      delay: 10_000,
    });
    // Branch 05: Google từ chối -> mock 403
    expect(plan.branches[4].state).toBe("Google từ chối");
    expect(plan.branches[4].steps[0]).toMatchObject({
      mock: "generativelanguage.googleapis.com",
      status: 403,
    });
    // Branch 06: Chưa kiểm được -> mock abort
    expect(plan.branches[5].steps[0]).toMatchObject({
      mock: "generativelanguage.googleapis.com",
      abort: true,
    });
    // Branch 07: Đã lưu -> uses explicit JSON example with optional #sideOpen + wait 500
    const saved = plan.branches[6];
    expect(saved.state).toBe("Đã lưu");
    expect(saved.steps.some((s) => "click" in s && s.click === "#sideOpen" && s.optional === true)).toBe(true);
    expect(saved.steps.some((s) => "wait" in s && s.wait === 500)).toBe(true);
    const fillStep = saved.steps.find((s) => "fill" in s);
    expect(fillStep && "fill" in fillStep && fillStep.value).toHaveLength(39);
  });

  it("supports filtering branches by name or number", () => {
    const flow = findFlowSpec(allFlows, "Notes", "Nhập mã Gemini")!;
    const plan = buildFlowRunPlan(flow, { branches: ["01", "Đã lưu"] });
    expect(plan.branches.map((b) => b.state)).toEqual(["Hộp trống", "Đã lưu"]);
  });

  it("respects skippedBranches on Desk Đăng nhập and resolves demo URLs", () => {
    const flow = findFlowSpec(allFlows, "Desk", "Đăng nhập")!;
    const plan = buildFlowRunPlan(flow);

    expect(plan.branches).toHaveLength(6);
    expect(plan.branches[0]).toMatchObject({ pageName: "Đăng nhập", state: undefined, url: "http://localhost:5180/login", skipped: false });
    expect(plan.branches[1]).toMatchObject({ state: "Sai mã", url: "http://localhost:5180/login?demo=wrong", skipped: false });
    expect(plan.branches[2]).toMatchObject({ state: "Bị khóa", url: "http://localhost:5180/login?demo=locked", skipped: false });
    expect(plan.branches[3]).toMatchObject({ state: "Đang vào", skipped: true });
    expect(plan.branches[4]).toMatchObject({ pageName: "Phiên", state: undefined, url: "http://localhost:5180/", skipped: false });
    expect(plan.branches[5]).toMatchObject({ state: "Server lỗi", skipped: true });

    // When includeSkipped is true, compiles mock steps for Đang vào & Server lỗi
    const full = buildFlowRunPlan(flow, { includeSkipped: true });
    expect(full.branches[3].skipped).toBe(false);
    expect(full.branches[3].steps[0]).toMatchObject({ mock: "/auth/login", delay: 10_000 });
    expect(full.branches[5].skipped).toBe(false);
    expect(full.branches[5].steps[0]).toMatchObject({ mock: "/auth/login", status: 500 });
  });

  it("marks outline flows without steps as skipped with a clear reason", () => {
    const outlineFlow = notesFlows.find((f) => f.isOutline && f.branches.length > 0)!;
    const plan = buildFlowRunPlan(outlineFlow, { url: "http://localhost:5173/" });
    expect(plan.branches.every((b) => b.skipped && Boolean(b.skipReason))).toBe(true);
  });
});
