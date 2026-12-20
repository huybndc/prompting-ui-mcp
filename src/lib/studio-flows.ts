import { DEFAULT_STATE, DEVICE_IDS, parseSteps, stateOf, type DeviceId, type Screen, type Step } from "./studio";

export type BranchTone = "ok" | "err" | "warn" | "neu";

export type FlowPattern = {
  slug: string;
  name: string;
  hasDoc: boolean;
  summary: string;
  branches: string[];
  apps: string[];
  appCount: number;
};

export type FlowBranchSpec = {
  num: string;
  patternBranch: string;
  state: string;
  badge: string;
  tone: BranchTone;
  expect: string;
  note?: string;
  /** Optional page override when a branch transitions to another page (e.g. Desk login -> Phiên). */
  pageName?: string;
};

export type AppFlowSpec = {
  id: string;
  app: string;
  name: string;
  pattern?: string;
  file: string;
  isOutline: boolean;
  summary?: string;
  url?: string;
  skippedBranches?: string[];
  /** Optional explicit capture JSON examples embedded in docs/flows/<app>.md, keyed by normalized state name. */
  exampleSteps?: Record<string, Step[]>;
  slots: Record<string, string>;
  branches: FlowBranchSpec[];
};

export type StudioFlowsPayload = {
  patterns: FlowPattern[];
  flows: AppFlowSpec[];
};

const FALLBACK_PATTERN_NAMES: Record<string, string> = {
  "nhap-ma-bi-mat": "Nhập mã bí mật",
  "dang-nhap": "Đăng nhập",
  "mat-mang": "Mất mạng / server lỗi",
  "form-co-loi": "Form có lỗi",
  "quyen-thiet-bi": "Quyền thiết bị",
  "het-han-muc": "Hết hạn mức",
  "trang-thai-rong": "Trạng thái rỗng",
  "xac-nhan-xoa": "Xác nhận xoá",
};

/** Normalize Vietnamese spelling variants (khoá/khóa, xoá/xóa) and whitespace for matching states. */
export function normalizeKey(raw: string): string {
  return raw
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/oá/g, "óa")
    .replace(/oà/g, "òa")
    .replace(/oả/g, "ỏa")
    .replace(/oã/g, "õa")
    .replace(/oạ/g, "ọa")
    .replace(/uý/g, "úy")
    .replace(/\s+/g, " ");
}

export function inferTone(label: string, hint = ""): BranchTone {
  const s = normalizeKey(`${label} ${hint}`);
  if (/(sai|từ chối|khóa|lỗi|chặn|hết|hỏng|401|403|429|500)/.test(s)) return "err";
  if (/(đang kiểm|đang vào|đang tải|đang gửi|chưa kiểm|chậm|delay|abort|mất mạng|gần hết|cần duyệt)/.test(s)) return "warn";
  if (/(đúng|đã lưu|vào được|đã vào|gửi xong|cho phép|có dữ liệu|đã chụp|đã bàn giao|đã chép|200)/.test(s)) return "ok";
  return "neu";
}

function summarizeBadge(rawMock: string, isMissing: boolean): string {
  if (isMissing) return "chưa chụp";
  const s = rawMock.replace(/`/g, "").trim();
  if (!s || s === "—" || s === "-") return "tại chỗ";
  if (/abort\s*:\s*true/i.test(s)) return "abort";
  const delay = /delay\s*:\s*(\d+)/i.exec(s);
  if (delay) {
    const ms = Number(delay[1]);
    return ms >= 1000 ? `delay ${Math.round(ms / 1000)}s` : `delay ${ms}ms`;
  }
  const st = /status\s*:\s*(\d{3})/i.exec(s);
  if (st) return `mock ${st[1]}`;
  const demo = /\?demo=[\w-]+/i.exec(s);
  if (demo) return demo[0];
  if (s.startsWith("/")) return "tại chỗ";
  return s.slice(0, 22);
}

function cleanCell(raw: string): string {
  return raw.replace(/`/g, "").replace(/\*\*/g, "").trim();
}

export function parsePatternReadme(md: string, patternDocs: Record<string, string> = {}): FlowPattern[] {
  const patterns: FlowPattern[] = [];
  const lines = md.split(/\r?\n/);
  let inTable = false;

  for (const line of lines) {
    if (/^\|\s*Mẫu\s*\|/i.test(line)) {
      inTable = true;
      continue;
    }
    if (!inTable) continue;
    if (/^\|\s*-+/.test(line)) continue;
    if (!line.trim().startsWith("|")) {
      if (patterns.length > 0) break;
      continue;
    }

    const cells = line
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim());
    if (cells.length < 3) continue;

    const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(cells[0]);
    const slug = (linkMatch ? linkMatch[1] : cells[0]).replace(/`/g, "").trim();
    if (!slug) continue;

    const doc = patternDocs[slug] ?? "";
    const titleMatch = /^#\s*Mẫu:\s*(.+)$/m.exec(doc);
    const summaryMatch = /^#[^\n]+\n+([^\n|#`>-][^\n]+)/m.exec(doc);

    const branches = cells[1]
      .split("·")
      .map((b) => b.trim())
      .filter(Boolean);

    const apps = [
      ...new Set(
        cells[2]
          .replace(/\([^)]*\)/g, "")
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean),
      ),
    ];

    patterns.push({
      slug,
      name: titleMatch?.[1]?.trim() || FALLBACK_PATTERN_NAMES[slug] || slug,
      hasDoc: Boolean(linkMatch || doc),
      summary: summaryMatch?.[1]?.trim() || "",
      branches,
      apps,
      appCount: apps.length,
    });
  }

  return patterns;
}

function expectFromSlots(patternBranch: string, state: string, slots: Record<string, string>, note: string): string {
  const k = normalizeKey(`${patternBranch} ${state}`);
  if (k.includes("hộp trống") || k.includes("mặc định")) {
    return slots["hộp"] ? `hiện ${slots["hộp"]}` : slots["ô"] ? `ô ${slots["ô"]}` : "trạng thái ban đầu";
  }
  if (k.includes("đang kiểm")) return slots["chờ"] || "Đang kiểm…";
  if (k.includes("đang vào")) return slots["đang vào"] || note || "Đang vào…";
  if (k.includes("mã đúng") || k === "đúng") return slots["báo đúng"] || "Mã dùng được";
  if (k.includes("sai dạng") || k.includes("từ chối") || k.includes("sai mã")) return slots["báo sai"] || "Báo sai";
  if (k.includes("chưa kiểm")) return slots["chưa rõ"] || "Chưa kiểm được";
  if (k.includes("đã lưu")) return slots["đã lưu"]?.replace(/^role=button\[name="([^"]+)"\].*$/, 'nút "$1"') || "Đã lưu";
  if (k.includes("bị khóa")) return slots["báo khoá"] || slots["báo khóa"] || "Bị khóa";
  if (k.includes("vào được")) return slots["vào rồi"] || "Đã vào";
  return note || state;
}

function parseStatusTable(md: string, slots: Record<string, string>): FlowBranchSpec[] {
  const lines = md.split(/\r?\n/);
  const out: FlowBranchSpec[] = [];
  let inTable = false;

  for (const line of lines) {
    if (/^\|\s*Nhánh chuẩn/i.test(line)) {
      inTable = true;
      continue;
    }
    if (!inTable) continue;
    if (/^\|\s*-+/.test(line)) continue;
    if (!line.trim().startsWith("|")) {
      if (out.length > 0) break;
      continue;
    }
    const cells = line
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim());
    if (cells.length < 3) continue;

    const patternBranch = cleanCell(cells[0]);
    const rawState = cells[1].trim();
    const rawMock = cells[2].trim();

    const isMissing = /chưa chụp/i.test(rawState);
    const pageRef = /dùng trang\s+`?([^`/]+)\s*\/\s*([^`)]+)`?/i.exec(rawState);
    const state = pageRef
      ? cleanCell(pageRef[2])
      : isMissing
        ? patternBranch
        : cleanCell(rawState);
    const pageName = pageRef ? cleanCell(pageRef[1]) : undefined;

    out.push({
      num: String(out.length + 1).padStart(2, "0"),
      patternBranch,
      state,
      badge: summarizeBadge(rawMock, isMissing),
      tone: inferTone(`${patternBranch} ${state}`, rawMock),
      expect: isMissing ? cleanCell(rawMock) : expectFromSlots(patternBranch, state, slots, cleanCell(rawMock)),
      note: cleanCell(rawMock),
      ...(pageName ? { pageName } : {}),
    });
  }

  return out;
}

export function parseAppFlowFile(md: string, file: string, patterns: FlowPattern[] = []): AppFlowSpec[] {
  const heading = /^#\s*([^:\n]+)/m.exec(md);
  const app = heading?.[1]?.trim() || file.replace(/^.*\//, "").replace(/\.md$/i, "");
  const docUrlMatch = /URL chạy local:\s*`?(https?:\/\/[^\s`)]+)`?/i.exec(md);
  const docUrl = docUrlMatch?.[1]?.replace(/[.,;]$/, "");
  const flows: AppFlowSpec[] = [];
  const seenNames = new Set<string>();

  // Parse explicit ```json capture examples embedded in the doc (e.g. Notes "Đã lưu")
  const exampleStepsByFlow = new Map<string, Record<string, Step[]>>();
  for (const m of md.matchAll(/```json\s*\n([\s\S]*?)```/gi)) {
    try {
      const parsed = JSON.parse(m[1]) as { name?: unknown; state?: unknown; steps?: unknown };
      if (typeof parsed.name === "string" && Array.isArray(parsed.steps)) {
        const steps = parseSteps(parsed.steps);
        if (Array.isArray(steps) && steps.length > 0) {
          const flowKey = normalizeKey(parsed.name);
          const stateKey = normalizeKey(typeof parsed.state === "string" ? parsed.state : DEFAULT_STATE);
          const map = exampleStepsByFlow.get(flowKey) ?? {};
          map[stateKey] = steps;
          exampleStepsByFlow.set(flowKey, map);
        }
      }
    } catch {
      // ignore non-JSON or unrelated code blocks
    }
  }

  // 1. Parse explicit LUỒNG blocks inside fenced code blocks
  const codeBlocks = [...md.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((m) => m[1]);
  for (const block of codeBlocks) {
    const flowStarts = [...block.matchAll(/^LUỒNG\s+([^\n]+)/gm)];
    for (let i = 0; i < flowStarts.length; i++) {
      const start = flowStarts[i].index ?? 0;
      const end = i + 1 < flowStarts.length ? (flowStarts[i + 1].index ?? block.length) : block.length;
      const chunk = block.slice(start, end);
      const headerLine = flowStarts[i][1].trim();
      const useMatch = /^(.+?)\s+DÙNG MẪU\s+([\w-]+)/.exec(headerLine);
      const hintMatch = /\(gắn(?: thêm)? mẫu\s+([\w-]+)/i.exec(headerLine);

      const rawName = (useMatch ? useMatch[1] : headerLine.replace(/\([^)]*\)/g, "")).trim();
      const pattern = useMatch?.[2] || hintMatch?.[1];
      if (!rawName || seenNames.has(normalizeKey(rawName))) continue;
      seenNames.add(normalizeKey(rawName));

      const slots: Record<string, string> = {};
      for (const m of chunk.matchAll(/^\s*\{\{([^}]+)\}\}\s*=\s*(.+)$/gm)) {
        slots[m[1].trim()] = m[2].trim().replace(/^"(.*)"$/, "$1");
      }

      const skippedBranches: string[] = [];
      for (const m of chunk.matchAll(/^\s*bỏ:\s*(.+)$/gim)) {
        const line = m[1].replace(/\([^)]*\)/g, "");
        for (const q of line.matchAll(/"([^"]+)"/g)) {
          skippedBranches.push(q[1].trim());
        }
      }

      let branches: FlowBranchSpec[] = [];
      if (useMatch) {
        branches = parseStatusTable(md, slots);
        if (branches.length === 0 && pattern) {
          const pat = patterns.find((p) => p.slug === pattern);
          if (pat) {
            branches = pat.branches.map((b, idx) => ({
              num: String(idx + 1).padStart(2, "0"),
              patternBranch: b,
              state: b,
              badge: "chưa chụp",
              tone: inferTone(b),
              expect: expectFromSlots(b, b, slots, ""),
            }));
          }
        }
      } else {
        const arrows = [...chunk.matchAll(/→\s*"([^"]+)"/g)].map((m) => m[1].trim());
        branches = arrows.map((st, idx) => ({
          num: String(idx + 1).padStart(2, "0"),
          patternBranch: st,
          state: st,
          badge: "dàn ý",
          tone: inferTone(st),
          expect: st,
        }));
      }

      const flowUrl = slots["url"] || docUrl;
      const exampleSteps = exampleStepsByFlow.get(normalizeKey(rawName));

      flows.push({
        id: `${normalizeKey(app).replace(/\s+/g, "-")}-${normalizeKey(rawName).replace(/\s+/g, "-")}`,
        app,
        name: rawName,
        ...(pattern ? { pattern } : {}),
        file,
        isOutline: !useMatch,
        ...(flowUrl ? { url: flowUrl } : {}),
        ...(skippedBranches.length > 0 ? { skippedBranches } : {}),
        ...(exampleSteps ? { exampleSteps } : {}),
        slots,
        branches,
      });
    }
  }

  // 2. Parse bullet outline items under "## Dàn ý các luồng khác"
  const outlineSec = /##\s*Dàn ý[^\n]*\n([\s\S]*)$/i.exec(md)?.[1] ?? "";
  for (const m of outlineSec.matchAll(/^-\s+\*\*([^*]+)\*\*\s*(.*)$/gm)) {
    const name = m[1].trim();
    if (!name || seenNames.has(normalizeKey(name))) continue;
    seenNames.add(normalizeKey(name));
    const rest = m[2].trim();
    const patMatch = /gắn mẫu\s+`([\w-]+)`/i.exec(rest);
    const pattern = patMatch?.[1];
    const pat = pattern ? patterns.find((p) => p.slug === pattern) : undefined;
    const summary = rest.replace(/^\*?\([^)]*\)\*?\s*:?\s*/, "").replace(/^:\s*/, "").trim();

    flows.push({
      id: `${normalizeKey(app).replace(/\s+/g, "-")}-${normalizeKey(name).replace(/\s+/g, "-")}`,
      app,
      name,
      ...(pattern ? { pattern } : {}),
      file,
      isOutline: true,
      ...(summary ? { summary } : {}),
      slots: {},
      branches: (pat?.branches ?? []).map((b, idx) => ({
        num: String(idx + 1).padStart(2, "0"),
        patternBranch: b,
        state: b,
        badge: "dàn ý",
        tone: inferTone(b),
        expect: b,
      })),
    });
  }

  return flows;
}

export type MatchedBranch = {
  branch: FlowBranchSpec;
  screen?: Screen;
  /** Newest screen on another device when the selected device has not been captured yet. */
  fallbackScreen?: Screen;
  devices: DeviceId[];
};

/** Match every branch of a flow against captured Studio screens for the selected device. */
export function matchFlowScreens(flow: AppFlowSpec, screens: Screen[], device: DeviceId): MatchedBranch[] {
  const appNorm = normalizeKey(flow.app);
  const flowNameNorm = normalizeKey(flow.name);
  const appScreens = screens
    .filter((s) => normalizeKey(s.app) === appNorm)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return flow.branches.map((branch) => {
    const targetStates = new Set([normalizeKey(branch.state), normalizeKey(branch.patternBranch)]);
    const targetPage = branch.pageName ? normalizeKey(branch.pageName) : flowNameNorm;

    const exact = appScreens.filter((s) => {
      const st = normalizeKey(stateOf(s));
      const pg = normalizeKey(s.name);
      if (pg === targetPage && targetStates.has(st)) return true;
      // Outline flows like "Đổi tên workspace" or "Hết hạn mức" live as specific states on a broader page (e.g. Phiên, Bàn giao),
      // but never match generic DEFAULT_STATE from unrelated pages.
      if (flow.isOutline && st !== normalizeKey(DEFAULT_STATE) && targetStates.has(st)) return true;
      return false;
    });

    const devices = [...new Set(exact.map((s) => s.device))];
    const onDevice = exact.find((s) => s.device === device);
    const fallbackScreen = onDevice ? undefined : exact[0];
    return { branch, screen: onDevice, fallbackScreen, devices };
  });
}

export type BranchCoverageStatus = "complete" | "partial" | "missing";

export type BranchCoverage = {
  num: string;
  patternBranch: string;
  state: string;
  pageName?: string;
  badge: string;
  tone: BranchTone;
  status: BranchCoverageStatus;
  capturedDevices: DeviceId[];
  missingDevices: DeviceId[];
  latestByDevice: Partial<Record<DeviceId, { id: string; createdAt: string }>>;
};

export type FlowCoverage = {
  id: string;
  name: string;
  pattern?: string;
  file: string;
  isOutline: boolean;
  totalBranches: number;
  completeBranches: number;
  partialBranches: number;
  missingBranches: number;
  branches: BranchCoverage[];
};

export type PageMatrixState = {
  state: string;
  capturedDevices: DeviceId[];
  missingDevices: DeviceId[];
  versions: number;
  latestAt: string;
};

export type PageMatrixRow = {
  name: string;
  states: PageMatrixState[];
};

export type AppCoverageReport = {
  app: string;
  devices: DeviceId[];
  summary: {
    totalFlows: number;
    detailedFlows: number;
    outlineFlows: number;
    totalBranches: number;
    completeBranches: number;
    partialBranches: number;
    missingBranches: number;
    branchCoveragePercent: number;
    slotCoveragePercent: number;
    totalCapturedScreens: number;
    totalPages: number;
  };
  flows: FlowCoverage[];
  pages: PageMatrixRow[];
};

/**
 * Compute coverage for an app by cross-checking its flow definitions (docs/flows/<app>.md)
 * against saved screens in .studio/index.json, plus a full page × state × device matrix.
 */
export function computeAppCoverage(
  app: string,
  allFlows: AppFlowSpec[],
  allScreens: Screen[],
  devices: DeviceId[] = DEVICE_IDS,
): AppCoverageReport {
  const targetDevices = devices.length > 0 ? [...new Set(devices)] : DEVICE_IDS;
  const appNorm = normalizeKey(app);
  const appFlows = allFlows.filter((f) => normalizeKey(f.app) === appNorm);
  const appScreens = allScreens
    .filter((s) => normalizeKey(s.app) === appNorm)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  let totalBranches = 0;
  let completeBranches = 0;
  let partialBranches = 0;
  let missingBranches = 0;
  let totalSlots = 0;
  let capturedSlots = 0;

  const flows: FlowCoverage[] = appFlows.map((flow) => {
    const flowNameNorm = normalizeKey(flow.name);
    let flowComplete = 0;
    let flowPartial = 0;
    let flowMissing = 0;

    const branches: BranchCoverage[] = flow.branches.map((branch) => {
      const targetStates = new Set([normalizeKey(branch.state), normalizeKey(branch.patternBranch)]);
      const targetPage = branch.pageName ? normalizeKey(branch.pageName) : flowNameNorm;

      const matched = appScreens.filter((s) => {
        const st = normalizeKey(stateOf(s));
        const pg = normalizeKey(s.name);
        if (pg === targetPage && targetStates.has(st)) return true;
        if (flow.isOutline && st !== normalizeKey(DEFAULT_STATE) && targetStates.has(st)) return true;
        return false;
      });

      const latestByDevice: Partial<Record<DeviceId, { id: string; createdAt: string }>> = {};
      for (const d of targetDevices) {
        const hit = matched.find((s) => s.device === d);
        if (hit) latestByDevice[d] = { id: hit.id, createdAt: hit.createdAt };
      }

      const capturedDevices = targetDevices.filter((d) => Boolean(latestByDevice[d]));
      const missingDevices = targetDevices.filter((d) => !latestByDevice[d]);
      const status: BranchCoverageStatus =
        capturedDevices.length === targetDevices.length
          ? "complete"
          : capturedDevices.length > 0
            ? "partial"
            : "missing";

      totalBranches += 1;
      totalSlots += targetDevices.length;
      capturedSlots += capturedDevices.length;
      if (status === "complete") {
        completeBranches += 1;
        flowComplete += 1;
      } else if (status === "partial") {
        partialBranches += 1;
        flowPartial += 1;
      } else {
        missingBranches += 1;
        flowMissing += 1;
      }

      return {
        num: branch.num,
        patternBranch: branch.patternBranch,
        state: branch.state,
        ...(branch.pageName ? { pageName: branch.pageName } : {}),
        badge: branch.badge,
        tone: branch.tone,
        status,
        capturedDevices,
        missingDevices,
        latestByDevice,
      };
    });

    return {
      id: flow.id,
      name: flow.name,
      ...(flow.pattern ? { pattern: flow.pattern } : {}),
      file: flow.file,
      isOutline: flow.isOutline,
      totalBranches: branches.length,
      completeBranches: flowComplete,
      partialBranches: flowPartial,
      missingBranches: flowMissing,
      branches,
    };
  });

  // Build page × state × device matrix from all captured screens for this app
  const pageMap = new Map<string, Map<string, { devices: Set<DeviceId>; versions: number; latestAt: string }>>();
  for (const s of appScreens) {
    const stateMap = pageMap.get(s.name) ?? new Map();
    pageMap.set(s.name, stateMap);
    const st = stateOf(s);
    const cur = stateMap.get(st);
    if (cur) {
      cur.devices.add(s.device);
      cur.versions += 1;
      if (s.createdAt > cur.latestAt) cur.latestAt = s.createdAt;
    } else {
      stateMap.set(st, { devices: new Set([s.device]), versions: 1, latestAt: s.createdAt });
    }
  }

  const pages: PageMatrixRow[] = [...pageMap.entries()]
    .map(([name, stateMap]) => ({
      name,
      states: [...stateMap.entries()]
        .map(([state, info]) => ({
          state,
          capturedDevices: targetDevices.filter((d) => info.devices.has(d)),
          missingDevices: targetDevices.filter((d) => !info.devices.has(d)),
          versions: info.versions,
          latestAt: info.latestAt,
        }))
        .sort((a, b) => Number(b.state === DEFAULT_STATE) - Number(a.state === DEFAULT_STATE) || a.state.localeCompare(b.state)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const detailedFlows = flows.filter((f) => !f.isOutline).length;
  const outlineFlows = flows.length - detailedFlows;

  return {
    app: appFlows[0]?.app ?? appScreens[0]?.app ?? app,
    devices: targetDevices,
    summary: {
      totalFlows: flows.length,
      detailedFlows,
      outlineFlows,
      totalBranches,
      completeBranches,
      partialBranches,
      missingBranches,
      branchCoveragePercent: totalBranches > 0 ? Math.round((completeBranches / totalBranches) * 100) : 0,
      slotCoveragePercent: totalSlots > 0 ? Math.round((capturedSlots / totalSlots) * 100) : 0,
      totalCapturedScreens: appScreens.length,
      totalPages: pages.length,
    },
    flows,
    pages,
  };
}