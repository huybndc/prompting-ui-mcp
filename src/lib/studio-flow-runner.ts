import { DEFAULT_STATE, DEVICE_IDS, parseSteps, type DeviceId, type Step } from "./studio";
import { normalizeKey, type AppFlowSpec, type FlowBranchSpec } from "./studio-flows";

export type PlannedBranchRun = {
  num: string;
  patternBranch: string;
  pageName: string;
  state?: string;
  url: string;
  steps: Step[];
  skipped: boolean;
  skipReason?: string;
};

export type FlowRunPlan = {
  app: string;
  flow: string;
  pattern?: string;
  url?: string;
  devices: DeviceId[];
  fullPage: boolean;
  waitMs?: number;
  branches: PlannedBranchRun[];
};

export type BuildFlowRunPlanOptions = {
  url?: string;
  branches?: string[];
  devices?: DeviceId[];
  fullPage?: boolean;
  waitMs?: number;
  includeSkipped?: boolean;
};

/** Resolve an app flow by exact name, normalized name, id, or pattern slug. */
export function findFlowSpec(flows: AppFlowSpec[], app: string, flowQuery: string): AppFlowSpec | undefined {
  const appNorm = normalizeKey(app);
  const qNorm = normalizeKey(flowQuery);
  const appFlows = flows.filter((f) => normalizeKey(f.app) === appNorm);
  return (
    appFlows.find((f) => normalizeKey(f.name) === qNorm) ??
    appFlows.find((f) => normalizeKey(f.id) === qNorm) ??
    appFlows.find((f) => f.pattern && normalizeKey(f.pattern) === qNorm)
  );
}

/** Expand safe placeholder values (e.g. `<AIza + 35 ký tự giả>`) at runtime without storing literal key-shaped strings in git. */
export function expandPlaceholderValue(raw: string): string {
  const m = /^<\s*([A-Za-z0-9._-]+)\s*\+\s*(\d+)\s*ký tự[^>]*>$/i.exec(raw.trim());
  if (!m) return raw;
  const prefix = m[1];
  const count = Math.min(Number(m[2]), 128);
  const fill = "0123456789abcdef".repeat(Math.ceil(count / 16)).slice(0, count);
  return `${prefix}${fill}`;
}

function parseOpenSteps(raw?: string): Step[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      const valid = parseSteps(parsed);
      if (Array.isArray(valid)) return valid;
    } catch {
      // fall through to click selector
    }
  }
  return [{ click: trimmed }];
}

function toExpectTarget(raw: string): string {
  const t = raw.trim();
  if (/^(text=|css=|xpath=|role=|[#.\[]|\w+\[)/.test(t) || /^(input|button|a|textarea|select)\b/.test(t)) {
    return t;
  }
  return `text=${t}`;
}

function parsePostSaveSteps(rawSavedSlot?: string): { extraSteps: Step[]; expectTarget: string } {
  if (!rawSavedSlot) return { extraSteps: [], expectTarget: "text=Đã lưu" };
  const paren = /\(([^)]+)\)\s*$/.exec(rawSavedSlot);
  const mainTarget = rawSavedSlot.replace(/\s*\([^)]+\)\s*$/, "").trim();
  const extraSteps: Step[] = [];

  if (paren) {
    const inside = paren[1];
    // e.g. "sau khi mở Cài đặt: #sideOpen optional → #gear"
    const arrowPart = inside.includes(":") ? inside.split(":").slice(1).join(":") : inside;
    for (const part of arrowPart.split(/→|->/)) {
      const token = part.trim();
      if (!token) continue;
      const opt = /\boptional\b/i.test(token);
      const sel = token.replace(/\boptional\b/gi, "").trim();
      if (sel) extraSteps.push({ click: sel, ...(opt ? { optional: true } : {}) });
    }
    if (extraSteps.length > 0) extraSteps.push({ wait: 500 });
  }

  return { extraSteps, expectTarget: toExpectTarget(mainTarget || "Đã lưu") };
}

function buildMockFromNote(server: string, note: string, defaultStatus = 200): Step | null {
  if (!server) return null;
  if (/abort\s*:\s*true/i.test(note)) {
    return { mock: server, status: 200, abort: true };
  }
  const delayMatch = /delay\s*:\s*(\d+)/i.exec(note);
  const statusMatch = /status\s*:\s*(\d{3})/i.exec(note);
  if (!delayMatch && !statusMatch) return null;
  const status = statusMatch ? Number(statusMatch[1]) : defaultStatus;
  const delay = delayMatch ? Math.min(Number(delayMatch[1]), 10_000) : undefined;
  const body = status === 200 ? '{"models":[]}' : "{}";
  return {
    mock: server,
    status,
    body,
    ...(delay !== undefined ? { delay } : {}),
  };
}

function resolveBranchUrl(baseUrl: string, note: string): string {
  const pathMatch = /(\/[\w\-./?=&%]*)/.exec(note);
  if (!pathMatch) return baseUrl;
  try {
    return new URL(pathMatch[1], baseUrl).href;
  } catch {
    return baseUrl;
  }
}

function compileBranchSteps(flow: AppFlowSpec, branch: FlowBranchSpec, baseUrl: string): { url: string; steps: Step[]; skipReason?: string } {
  const stateKey = normalizeKey(branch.state);
  const patternKey = normalizeKey(branch.patternBranch);
  const slots = flow.slots;
  const note = branch.note ?? "";

  // 1. Explicit JSON example steps embedded in docs/flows/<app>.md take precedence
  const explicit = flow.exampleSteps?.[stateKey] ?? flow.exampleSteps?.[patternKey];
  if (explicit && explicit.length > 0) {
    const expanded = explicit.map((s) => ("fill" in s ? { ...s, value: expandPlaceholderValue(s.value) } : s));
    return { url: baseUrl, steps: expanded };
  }

  if (flow.isOutline) {
    return { url: baseUrl, steps: [], skipReason: "Luồng mới ở mức dàn ý, chưa có bước chụp tự động" };
  }

  // 2. Pattern: nhap-ma-bi-mat
  if (flow.pattern === "nhap-ma-bi-mat") {
    const open = parseOpenSteps(slots["mở"]);
    const box = slots["hộp"] || "#keyDlg";
    const input = slots["ô"] || "#keyDlg input";
    const badKey = expandPlaceholderValue(slots["mã sai dạng"] || "abc123");
    const goodKey = expandPlaceholderValue(slots["mã đúng dạng"] || "<AIza + 35 ký tự giả>");
    const server = slots["server"] || "";
    const waitText = slots["chờ"] || "Đang kiểm…";
    const okText = slots["báo đúng"] || "Mã dùng được";
    const badText = slots["báo sai"] || "Mã chưa đúng";
    const unknownText = slots["chưa rõ"] || "Chưa kiểm được";
    const saveBtn = slots["lưu"] || "#keySave";

    if (patternKey.includes("hộp trống")) {
      return { url: baseUrl, steps: [...open, { expect: toExpectTarget(box) }] };
    }
    if (patternKey.includes("mã sai dạng")) {
      return { url: baseUrl, steps: [...open, { fill: input, value: badKey }, { expect: toExpectTarget(badText) }] };
    }
    if (patternKey.includes("đang kiểm")) {
      const mock = buildMockFromNote(server, note, 200) ?? { mock: server, status: 200, delay: 10_000, body: '{"models":[]}' };
      return { url: baseUrl, steps: [mock, ...open, { fill: input, value: goodKey }, { expect: toExpectTarget(waitText) }] };
    }
    if (patternKey.includes("mã đúng")) {
      const mock = buildMockFromNote(server, note, 200) ?? { mock: server, status: 200, body: '{"models":[]}' };
      return { url: baseUrl, steps: [mock, ...open, { fill: input, value: goodKey }, { expect: toExpectTarget(okText) }] };
    }
    if (patternKey.includes("từ chối")) {
      const mock = buildMockFromNote(server, note, 403) ?? { mock: server, status: 403, body: "{}" };
      return { url: baseUrl, steps: [mock, ...open, { fill: input, value: goodKey }, { expect: toExpectTarget(badText) }] };
    }
    if (patternKey.includes("chưa kiểm")) {
      const mock = buildMockFromNote(server, note, 200) ?? { mock: server, status: 200, abort: true };
      return { url: baseUrl, steps: [mock, ...open, { fill: input, value: goodKey }, { expect: toExpectTarget(unknownText) }] };
    }
    if (patternKey.includes("đã lưu")) {
      const mock = buildMockFromNote(server, note, 200) ?? { mock: server, status: 200, body: '{"models":[]}' };
      const { extraSteps, expectTarget } = parsePostSaveSteps(slots["đã lưu"]);
      return {
        url: baseUrl,
        steps: [
          mock,
          ...open,
          { fill: input, value: goodKey },
          { expect: toExpectTarget(okText) },
          { click: saveBtn },
          ...extraSteps,
          { expect: expectTarget },
        ],
      };
    }
  }

  // 3. Pattern: dang-nhap
  if (flow.pattern === "dang-nhap") {
    const input = slots["ô"];
    const btn = slots["nút"];
    const server = slots["server"] || "";

    // Direct demo/path URL specified in docs/flows table (e.g. /login, /login?demo=wrong, /)
    if (/^\/[\w\-./?=&%]*/.test(note.trim())) {
      const url = resolveBranchUrl(baseUrl, note);
      const steps: Step[] = [];
      if (patternKey.includes("sai mã") && slots["báo sai"]) steps.push({ expect: toExpectTarget(slots["báo sai"]) });
      else if (patternKey.includes("bị khóa") && (slots["báo khoá"] || slots["báo khóa"])) {
        steps.push({ expect: toExpectTarget(slots["báo khoá"] || slots["báo khóa"]) });
      }
      return { url, steps };
    }

    if (patternKey.includes("mặc định")) {
      return { url: baseUrl, steps: input ? [{ expect: toExpectTarget(input) }] : [] };
    }

    if (!input || !btn) {
      return { url: baseUrl, steps: [], skipReason: "Thiếu selector {{ô}} hoặc {{nút}} trong docs/flows" };
    }

    const mock = buildMockFromNote(server, note);
    if (patternKey.includes("sai mã")) {
      return {
        url: baseUrl,
        steps: [
          ...(mock ? [mock] : server ? [{ mock: server, status: 401, body: '{"error":"bad code"}' } as Step] : []),
          { fill: input, value: slots["sai"] || "wrong-code" },
          { click: btn },
          ...(slots["báo sai"] ? [{ expect: toExpectTarget(slots["báo sai"]) } as Step] : []),
        ],
      };
    }
    if (patternKey.includes("bị khóa")) {
      const lockMsg = slots["báo khoá"] || slots["báo khóa"];
      return {
        url: baseUrl,
        steps: [
          ...(mock ? [mock] : server ? [{ mock: server, status: 429, body: '{"error":"locked"}' } as Step] : []),
          { fill: input, value: slots["sai"] || "wrong-code" },
          { click: btn },
          ...(lockMsg ? [{ expect: toExpectTarget(lockMsg) } as Step] : []),
        ],
      };
    }
    if (patternKey.includes("đang vào")) {
      return {
        url: baseUrl,
        steps: [
          ...(mock ? [mock] : server ? [{ mock: server, status: 200, delay: 10_000, body: "{}" } as Step] : []),
          { fill: input, value: slots["đúng"] || "valid-code" },
          { click: btn },
          ...(slots["đang vào"] ? [{ expect: toExpectTarget(slots["đang vào"]) } as Step] : []),
        ],
      };
    }
    if (patternKey.includes("server lỗi")) {
      return {
        url: baseUrl,
        steps: [
          ...(mock ? [mock] : server ? [{ mock: server, status: 500, body: '{"error":"server error"}' } as Step] : []),
          { fill: input, value: slots["đúng"] || "valid-code" },
          { click: btn },
          ...(slots["báo lỗi"] ? [{ expect: toExpectTarget(slots["báo lỗi"]) } as Step] : []),
        ],
      };
    }
    if (patternKey.includes("vào được")) {
      return {
        url: baseUrl,
        steps: [
          ...(mock ? [mock] : server ? [{ mock: server, status: 200, body: '{"ok":true}' } as Step] : []),
          { fill: input, value: slots["đúng"] || "valid-code" },
          { click: btn },
        ],
      };
    }
  }

  return {
    url: baseUrl,
    steps: [],
    skipReason: flow.isOutline
      ? "Luồng mới ở mức dàn ý, chưa có bước chụp tự động"
      : "Chưa có quy tắc bước tự động cho nhánh này",
  };
}

/**
 * Compile an AppFlowSpec into an ordered list of branch captures ready to run sequentially.
 */
export function buildFlowRunPlan(flow: AppFlowSpec, opts: BuildFlowRunPlanOptions = {}): FlowRunPlan {
  const baseUrl = (opts.url || flow.url || "").trim();
  const devices = opts.devices && opts.devices.length > 0 ? [...new Set(opts.devices)] : DEVICE_IDS;
  const skippedSet = new Set((flow.skippedBranches ?? []).map((b) => normalizeKey(b)));
  const branchFilter = opts.branches && opts.branches.length > 0 ? new Set(opts.branches.map((b) => normalizeKey(b))) : null;

  const selectedBranches = branchFilter
    ? flow.branches.filter(
        (b) => branchFilter.has(normalizeKey(b.state)) || branchFilter.has(normalizeKey(b.patternBranch)) || branchFilter.has(b.num),
      )
    : flow.branches;

  const planned: PlannedBranchRun[] = selectedBranches.map((branch) => {
    const pageName = branch.pageName || flow.name;
    const state = normalizeKey(branch.state) === normalizeKey(DEFAULT_STATE) ? undefined : branch.state;

    if (!baseUrl) {
      return {
        num: branch.num,
        patternBranch: branch.patternBranch,
        pageName,
        state,
        url: "",
        steps: [],
        skipped: true,
        skipReason: "Thiếu URL để mở app (truyền url hoặc khai báo URL chạy local trong docs/flows)",
      };
    }

    if (!opts.includeSkipped && (skippedSet.has(normalizeKey(branch.patternBranch)) || skippedSet.has(normalizeKey(branch.state)))) {
      return {
        num: branch.num,
        patternBranch: branch.patternBranch,
        pageName,
        state,
        url: baseUrl,
        steps: [],
        skipped: true,
        skipReason: "Nhánh đang đánh dấu bỏ trong docs/flows",
      };
    }

    const compiled = compileBranchSteps(flow, branch, baseUrl);
    if (compiled.skipReason) {
      return {
        num: branch.num,
        patternBranch: branch.patternBranch,
        pageName,
        state,
        url: compiled.url,
        steps: compiled.steps,
        skipped: true,
        skipReason: compiled.skipReason,
      };
    }

    return {
      num: branch.num,
      patternBranch: branch.patternBranch,
      pageName,
      state,
      url: compiled.url,
      steps: compiled.steps,
      skipped: false,
    };
  });

  return {
    app: flow.app,
    flow: flow.name,
    ...(flow.pattern ? { pattern: flow.pattern } : {}),
    ...(baseUrl ? { url: baseUrl } : {}),
    devices,
    fullPage: Boolean(opts.fullPage),
    ...(opts.waitMs !== undefined ? { waitMs: opts.waitMs } : {}),
    branches: planned,
  };
}
