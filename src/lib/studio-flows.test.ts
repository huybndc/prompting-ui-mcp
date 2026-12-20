import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { computeAppCoverage, matchFlowScreens, normalizeKey, parseAppFlowFile, parsePatternReadme } from "./studio-flows";
import type { Screen } from "./studio";

const scr = (p: Partial<Screen>): Screen => ({
  id: "s1",
  app: "Notes",
  name: "Nhập mã Gemini",
  device: "iphone",
  width: 804,
  height: 1748,
  source: "agent",
  by: "Antigravity",
  createdAt: "2026-11-26T11:24:00.000Z",
  ...p,
});

describe("studio-flows parser", () => {
  const flowsDir = path.join(process.cwd(), "docs", "flows");
  const patternsReadme = readFileSync(path.join(flowsDir, "patterns", "README.md"), "utf8");
  const nhapMaDoc = readFileSync(path.join(flowsDir, "patterns", "nhap-ma-bi-mat.md"), "utf8");
  const dangNhapDoc = readFileSync(path.join(flowsDir, "patterns", "dang-nhap.md"), "utf8");

  it("normalizes Vietnamese tone variants for state matching", () => {
    expect(normalizeKey("Bị khoá")).toBe(normalizeKey("Bị khóa"));
    expect(normalizeKey("  Xác nhận xoá ")).toBe("xác nhận xóa");
  });

  it("parses all 8 flow patterns and app counts from patterns/README.md", () => {
    const patterns = parsePatternReadme(patternsReadme, {
      "nhap-ma-bi-mat": nhapMaDoc,
      "dang-nhap": dangNhapDoc,
    });
    expect(patterns).toHaveLength(8);
    expect(patterns[0]).toMatchObject({
      slug: "nhap-ma-bi-mat",
      name: "Nhập mã bí mật",
      hasDoc: true,
      appCount: 1,
      apps: ["Notes"],
    });
    expect(patterns[0].branches).toHaveLength(7);
    expect(patterns[1]).toMatchObject({
      slug: "dang-nhap",
      name: "Đăng nhập",
      appCount: 2,
      apps: ["Desk", "Notes"],
    });
    const matMang = patterns.find((p) => p.slug === "mat-mang");
    expect(matMang?.appCount).toBe(3);
  });

  it("parses Notes attached flow + outline flows from docs/flows/notes.md", () => {
    const patterns = parsePatternReadme(patternsReadme, { "nhap-ma-bi-mat": nhapMaDoc });
    const notesMd = readFileSync(path.join(flowsDir, "notes.md"), "utf8");
    const flows = parseAppFlowFile(notesMd, "docs/flows/notes.md", patterns);

    expect(flows[0]).toMatchObject({
      app: "Notes",
      name: "Nhập mã Gemini",
      pattern: "nhap-ma-bi-mat",
      isOutline: false,
    });
    expect(flows[0].branches).toHaveLength(7);
    expect(flows[0].branches[4]).toMatchObject({
      patternBranch: "Bị từ chối",
      state: "Google từ chối",
      badge: "mock 403",
      tone: "err",
    });
    expect(flows[0].branches[6]).toMatchObject({
      state: "Đã lưu",
      badge: "mock 200",
      tone: "ok",
    });
    expect(flows.length).toBeGreaterThanOrEqual(4);
  });

  it("parses Desk attached login flow and matches normalized state names", () => {
    const patterns = parsePatternReadme(patternsReadme, { "dang-nhap": dangNhapDoc });
    const deskMd = readFileSync(path.join(flowsDir, "desk.md"), "utf8");
    const flows = parseAppFlowFile(deskMd, "docs/flows/desk.md", patterns);
    const login = flows.find((f) => f.name === "Đăng nhập")!;
    expect(login.pattern).toBe("dang-nhap");
    expect(login.branches).toHaveLength(6);

    const matched = matchFlowScreens(
      login,
      [
        scr({ id: "b1", app: "Desk", name: "Đăng nhập", state: undefined, device: "iphone" }),
        scr({ id: "b2", app: "Desk", name: "Đăng nhập", state: "Sai mã", device: "iphone" }),
        scr({ id: "b3", app: "Desk", name: "Đăng nhập", state: "Bị khóa", device: "ipad" }),
      ],
      "iphone",
    );

    expect(matched[0].screen?.id).toBe("b1");
    expect(matched[1].screen?.id).toBe("b2");
    expect(matched[2].screen).toBeUndefined();
    expect(matched[2].fallbackScreen?.id).toBe("b3");
    expect(matched[2].devices).toEqual(["ipad"]);
  });

  it("does not falsely match generic Mặc định from unrelated pages on outline flows", () => {
    const patterns = parsePatternReadme(patternsReadme, { "dang-nhap": dangNhapDoc });
    const notesMd = readFileSync(path.join(flowsDir, "notes.md"), "utf8");
    const flows = parseAppFlowFile(notesMd, "docs/flows/notes.md", patterns);
    const notesLogin = flows.find((f) => f.name === "Đăng nhập")!;
    const matched = matchFlowScreens(
      notesLogin,
      [scr({ id: "h-home", app: "Notes", name: "Trang chủ", state: undefined, device: "iphone" })],
      "iphone",
    );
    expect(matched.filter((m) => m.screen || m.fallbackScreen)).toHaveLength(0);
  });

  it("extracts url, skippedBranches and exampleSteps from flow docs", () => {
    const patterns = parsePatternReadme(patternsReadme, {
      "nhap-ma-bi-mat": nhapMaDoc,
      "dang-nhap": dangNhapDoc,
    });
    const notesFlows = parseAppFlowFile(readFileSync(path.join(flowsDir, "notes.md"), "utf8"), "docs/flows/notes.md", patterns);
    expect(notesFlows[0].url).toBe("http://localhost:5173/");
    expect(notesFlows[0].exampleSteps?.[normalizeKey("Đã lưu")]?.length).toBeGreaterThanOrEqual(5);

    const deskFlows = parseAppFlowFile(readFileSync(path.join(flowsDir, "desk.md"), "utf8"), "docs/flows/desk.md", patterns);
    expect(deskFlows[0].url).toBe("http://localhost:5180/login");
    expect(deskFlows[0].skippedBranches).toEqual(["Đang vào", "Server lỗi"]);
  });

  it("computes app coverage across flow branches and page × state × device matrix", () => {
    const patterns = parsePatternReadme(patternsReadme, { "dang-nhap": dangNhapDoc });
    const deskFlows = parseAppFlowFile(readFileSync(path.join(flowsDir, "desk.md"), "utf8"), "docs/flows/desk.md", patterns);
    const screens: Screen[] = [
      scr({ id: "1", app: "Desk", name: "Đăng nhập", state: undefined, device: "iphone" }),
      scr({ id: "2", app: "Desk", name: "Đăng nhập", state: undefined, device: "ipad" }),
      scr({ id: "3", app: "Desk", name: "Đăng nhập", state: undefined, device: "desktop" }),
      scr({ id: "4", app: "Desk", name: "Đăng nhập", state: "Sai mã", device: "iphone" }),
      scr({ id: "5", app: "Desk", name: "Phiên", state: undefined, device: "iphone" }),
    ];

    const cov = computeAppCoverage("Desk", deskFlows, screens, ["iphone", "ipad", "desktop"]);
    expect(cov.app).toBe("Desk");
    const loginFlow = cov.flows.find((f) => f.name === "Đăng nhập")!;
    expect(loginFlow.branches[0]).toMatchObject({
      state: "Mặc định",
      status: "complete",
      capturedDevices: ["iphone", "ipad", "desktop"],
      missingDevices: [],
    });
    expect(loginFlow.branches[1]).toMatchObject({
      state: "Sai mã",
      status: "partial",
      capturedDevices: ["iphone"],
      missingDevices: ["ipad", "desktop"],
    });
    expect(loginFlow.branches[2]).toMatchObject({
      state: "Bị khóa",
      status: "missing",
      capturedDevices: [],
      missingDevices: ["iphone", "ipad", "desktop"],
    });
    expect(loginFlow.completeBranches).toBe(1);
    expect(loginFlow.partialBranches).toBe(2); // Sai mã + Vào được (Phiên/Mặc định on iphone)
    expect(loginFlow.missingBranches).toBe(3);

    expect(cov.pages).toHaveLength(2);
    const loginPage = cov.pages.find((p) => p.name === "Đăng nhập")!;
    expect(loginPage.states[0]).toMatchObject({ state: "Mặc định", missingDevices: [], versions: 3 });
    expect(loginPage.states[1]).toMatchObject({ state: "Sai mã", capturedDevices: ["iphone"], missingDevices: ["ipad", "desktop"] });
  });
});
