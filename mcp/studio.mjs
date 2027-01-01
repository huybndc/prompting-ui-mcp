#!/usr/bin/env node
// Prompting UI Studio MCP: lets any agent capture, upload and look at saved screens in the /studio library.
// Uses the HTTP API when the Prompting dev server is running, and falls back to standalone in-process execution when it is not.
import { appendFile, mkdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { compactCoverage, compactQueue, compactScreens } from "./compact.mjs";
import { marksFindings } from "./marks-check.mjs";
import { phoneFindings } from "./phone-check.mjs";
import { detectWithDensity } from "./density-check.mjs";
import { IMPECCABLE_VERSION, checkTargetUrl, findBrowser, findImpeccableCli, runDetect, analyzeFindings } from "./design-check.mjs";
import { callLocalRoute, isConnectError } from "./studio-standalone.mjs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = (process.env.PROMPTING_URL || "http://localhost:3000").replace(/\/$/, "");
const STANDALONE_MODE = (process.env.STUDIO_STANDALONE || "").trim().toLowerCase();
const FORCE_STANDALONE = STANDALONE_MODE === "1" || STANDALONE_MODE === "true";
const DISABLE_STANDALONE = STANDALONE_MODE === "0" || STANDALONE_MODE === "false";
const AGENT = process.env.STUDIO_AGENT_NAME || "agent";
const DEVICES = ["iphone", "ipad", "desktop"];
const STUDIO_DIR = process.env.STUDIO_DIR || join(HERE, "..", ".studio");

/** studio_check chạy ngay trong MCP (không qua server), nên tự ghi log như catalog. Lỗi ghi log không làm hỏng lượt gọi. */
async function logCheck(entry) {
  try {
    await mkdir(STUDIO_DIR, { recursive: true });
    await appendFile(join(STUDIO_DIR, "log.jsonl"), JSON.stringify({ at: new Date().toISOString(), ...entry }) + "\n");
  } catch {
    // bỏ qua
  }
}

async function requestApi(path, init) {
  if (FORCE_STANDALONE) return callLocalRoute(path, init);
  try {
    return await fetch(`${BASE}${path}`, init);
  } catch (err) {
    if (DISABLE_STANDALONE || !isConnectError(err)) {
      throw new Error(`Không kết nối được Prompting tại ${BASE}${!isConnectError(err) ? " (ngắt kết nối sau khi gửi, không tự chạy lại để tránh trùng dữ liệu)" : ". Bật dev server trước (npm run dev)."}`);
    }
    return callLocalRoute(path, init);
  }
}

async function api(path, init) {
  const res = await requestApi(path, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

const text = (v) => ({ content: [{ type: "text", text: typeof v === "string" ? v : JSON.stringify(v) }] }); // compact: indentation was ~40% of list answers
const brief = (s) => ({
  id: s.id,
  app: s.app,
  name: s.name,
  state: s.state || "Mặc định",
  device: s.device,
  size: `${s.width}x${s.height}`,
  by: s.by,
  url: s.url,
  note: s.note,
  layout: s.layout,
  ...(s.review ? { review: s.review } : {}),
  createdAt: s.createdAt,
  view: `${BASE}/studio?app=${encodeURIComponent(s.app)}&screen=${s.id}`,
});

const server = new McpServer(
  { name: "prompting-studio", version: "0.5.0" },
  {
    instructions:
      "Vòng làm UI cho agent: 1) Tìm mẫu ở MCP prompting-catalog (ui_search, ui_get) trước khi tự thiết kế. 2) Sửa code, rồi studio_capture (giữ nguyên app/name/state để thành bản mới; luồng nhiều bước dùng steps và kết bằng expect). 3) studio_check(url) quét kỹ thuật và đo mật độ. Nếu thiếu số đo thì chưa chấm bố cục và mật độ. Dùng capturedId để đo theo trạng thái đã chụp, screenId hoặc compareUrl làm mốc app thật. Sửa lỗi rồi quét lại. 4) studio_review(id, nhận xét) cho từng màn đã chụp. 5) studio_coverage để biết trạng thái/thiết bị còn thiếu, studio_run_flow để chạy cả luồng. 6) studio_review_queue để đọc mockup User đã duyệt và các yêu cầu sửa; agent không duyệt thay User. Chạy độc lập không cần dev server Prompting (tự dùng PROMPTING_URL nếu đang chạy, hoặc xử lý trực tiếp trong tiến trình khi server tắt).",
  },
);

server.registerTool(
  "studio_list_apps",
  { description: "List apps in the Prompting UI library with screen counts." },
  async () => text((await api("/api/studio")).apps),
);

server.registerTool(
  "studio_list_screens",
  {
    description:
      "List saved screens, newest first, one line each (id | name | state | device | by | time). By default only the newest version of each page × state × device.",
    inputSchema: {
      app: z.string().optional().describe("e.g. 'Desk'"),
      name: z.string().optional().describe("Page or state, loose match without diacritics"),
      limit: z.number().int().min(1).max(500).optional().describe("Default 40"),
      all: z.boolean().optional().describe("Every version, not only the newest"),
      detail: z.boolean().optional().describe("Full JSON with note, url and /studio link"),
    },
  },
  async ({ app, name, limit, all, detail }) => {
    const q = app ? `?app=${encodeURIComponent(app)}` : "";
    const start = Date.now();
    const raw = (await api(`/api/studio${q}`)).screens;
    let result;
    let count;
    if (detail) {
      const picked = raw.slice(0, limit ?? 40).map(brief);
      result = text(picked);
      count = picked.length;
    } else {
      const c = compactScreens(raw, { name, limit, all });
      result = text(c.text);
      count = c.count;
    }
    await logCheck({ op: "list", tool: "studio_list_screens", app: app ?? null, name: name ?? null, count, bytes: Buffer.byteLength(result.content[0].text, "utf8"), ms: Date.now() - start, by: AGENT, ok: true });
    return result;
  },
);

// One flat object instead of a 7-way union: the union was ~2,000 chars of every capture schema (it
// appears twice). The server's parseSteps checks each step and, on a bad one, says what is allowed.
const STEP_SCHEMA = z.object({
  click: z.string(), fill: z.string(), value: z.string(), optional: z.boolean(), press: z.string(), wait: z.number(),
  goto: z.string(), expect: z.string(), mock: z.string(), status: z.number(), body: z.string(), delay: z.number(), abort: z.boolean(),
}).partial();

const REVIEW_SCHEMA = z.union([
  z.string(),
  z.object({ score: z.number().min(1).max(5).optional(), comment: z.string() }),
]);

server.registerTool(
  "studio_capture",
  {
    description:
      "Screenshot a localhost page at iphone 402x874, ipad 810x1080, desktop 1280x720 into /studio (page `name` + `state`; same name/state = new version). Returns screens with viewport density before each PNG, per-step reports and near-duplicate name warnings.",
    inputSchema: {
      app: z.string().describe("e.g. 'Desk'"),
      name: z.string().describe("Page in Vietnamese, e.g. 'Đăng nhập'"),
      state: z.string().optional().describe("e.g. 'Nhập lỗi'; omit for default"),
      url: z.string().optional().describe("http://localhost:PORT/path (or per item in states)"),
      devices: z.array(z.enum(DEVICES)).optional().describe("Default: all three"),
      note: z.string().optional(),
      review: REVIEW_SCHEMA.optional(),
      waitMs: z.number().optional().describe("Default 600"),
      fullPage: z.boolean().optional(),
      screenId: z.string().optional().describe("Mã ảnh app thật cùng màn, trạng thái và thiết bị để so mật độ"),
      steps: z
        .array(STEP_SCHEMA)
        .optional()
        .describe(
          "Max 30, run before each shot. One action per step: click|fill+value|press|wait ms|goto /path|expect text|mock url (+status, body, delay, abort). End with expect.",
        ),
      states: z
        .array(
          z.object({
            state: z.string().optional(),
            url: z.string().optional(),
            steps: z.array(STEP_SCHEMA).optional(),
            note: z.string().optional(),
            review: REVIEW_SCHEMA.optional(),
          }),
        )
        .optional()
        .describe("Several states of this page in one browser launch (max 20)"),
    },
  },
  async ({ app, name, state, url, devices, note, review, waitMs, fullPage, screenId, steps, states }) => {
    const { screens, stepReports, warnings } = await api("/api/studio/capture", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ app, name, state, url, devices, note, review, waitMs, fullPage, screenId, steps, states, by: AGENT }),
    });
    const out = { screens: screens.map(brief) };
    if (Array.isArray(stepReports) && stepReports.some((r) => r.steps?.length > 0)) {
      out.stepReports = stepReports;
    }
    if (Array.isArray(warnings) && warnings.length > 0) {
      out.warnings = warnings;
    }
    return text(out);
  },
);

server.registerTool(
  "studio_delete",
  {
    description:
      "Delete saved draft or broken screens from the /studio library. Pass id, ids, or app + at least one of name/state/device (never deletes an entire app at once).",
    inputSchema: {
      id: z.string().optional().describe("Single screen UUID to delete"),
      ids: z.array(z.string()).optional().describe("List of screen UUIDs to delete"),
      app: z.string().optional().describe("App name (must be combined with name, state, or device)"),
      name: z.string().optional().describe("Screen/page name filter"),
      state: z.string().optional().describe("State name filter (e.g. 'Mặc định', 'Sai mã')"),
      device: z.enum(DEVICES).optional().describe("Device filter"),
    },
  },
  async ({ id, ids, app, name, state, device }) => {
    const res = await api("/api/studio/screens", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, ids, app, name, state, device, by: AGENT }),
    });
    return text({ deleted: res.deleted, screens: res.screens.map(brief) });
  },
);

server.registerTool(
  "studio_coverage",
  {
    description:
      "Report UI capture coverage for an app by cross-checking flow branches in docs/flows/<app>.md against .studio/index.json, plus a full page × state × device matrix showing captured and missing devices.",
    inputSchema: {
      app: z.string().describe("App name, e.g. 'Notes', 'Desk', 'Prompting'"),
      devices: z.array(z.enum(DEVICES)).optional().describe("Devices to check coverage against (defaults to all three)"),
      detail: z.boolean().optional().describe("Full matrix with screen ids (default: summary + only what is missing)"),
    },
  },
  async ({ app, devices, detail }) => {
    const params = new URLSearchParams({ app });
    if (devices?.length) params.set("devices", devices.join(","));
    const cov = await api(`/api/studio/coverage?${params.toString()}`);
    return text(detail ? cov : compactCoverage(cov));
  },
);

server.registerTool(
  "studio_run_flow",
  {
    description:
      "Read a flow definition and its mock/step rules from docs/flows/<app>.md, run each branch sequentially via Playwright, save screenshots to /studio, and return a detailed per-branch report (or pass dryRun: true to inspect the compiled steps first).",
    inputSchema: {
      app: z.string().describe("App name, e.g. 'Notes', 'Desk'"),
      flow: z.string().describe("Flow name, id, or pattern slug, e.g. 'Nhập mã Gemini' or 'Đăng nhập'"),
      url: z.string().optional().describe("Override local URL from docs/flows (e.g. http://localhost:5173/)"),
      branches: z.array(z.string()).optional().describe("Optional subset of branch names, state names, or numbers ('01', 'Đã lưu') to run"),
      devices: z.array(z.enum(DEVICES)).optional().describe("Devices to capture (defaults to all three)"),
      fullPage: z.boolean().optional().describe("Capture full scrollable page (default false)"),
      waitMs: z.number().optional().describe("Extra wait after load per branch, default 600"),
      includeSkipped: z.boolean().optional().describe("Also attempt branches marked 'bỏ:' in docs/flows (default false)"),
      dryRun: z.boolean().optional().describe("Return the compiled plan and steps without running Playwright (default false)"),
      note: z.string().optional().describe("Optional note attached to captured screens"),
    },
  },
  async ({ app, flow, url, branches, devices, fullPage, waitMs, includeSkipped, dryRun, note }) => {
    const res = await api("/api/studio/flows/run", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ app, flow, url, branches, devices, fullPage, waitMs, includeSkipped, dryRun, note, by: AGENT }),
    });
    if (res.dryRun) return text(res);
    return text({
      ...res,
      results: res.results.map((r) => ({
        ...r,
        ...(r.screens ? { screens: r.screens.map(brief) } : {}),
      })),
    });
  },
);

server.registerTool(
  "studio_upload",
  {
    description:
      "Save a PNG you already made (e.g. with Playwright after clicking through a multi-step flow) into the library. Take it at the device viewport: iphone 402x874, ipad 810x1080, desktop 1280x720.",
    inputSchema: {
      app: z.string(),
      name: z.string(),
      state: z.string().optional(),
      device: z.enum(DEVICES),
      png_path: z.string().describe("Absolute path to the PNG on this machine"),
      url: z.string().optional(),
      note: z.string().optional(),
      review: REVIEW_SCHEMA.optional().describe("Optional self-review shown beside the screen in /studio"),
    },
  },
  async ({ app, name, state, device, png_path, url, note, review }) => {
    const png = (await readFile(png_path)).toString("base64");
    const { screen, warnings } = await api("/api/studio/screens", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ app, name, state, device, png, url, note, review, by: AGENT }),
    });
    return text(warnings?.length ? { screen: brief(screen), warnings } : brief(screen));
  },
);

server.registerTool(
  "studio_review",
  {
    description: "Attach or update a self-review (comment and optional 1-5 score) on a saved screen so User can see it beside the image in /studio.",
    inputSchema: {
      id: z.string().describe("Screen UUID"),
      comment: z.string().describe("Concise Vietnamese review notes (what looks good, what still looks AI-made or broken)"),
      score: z.number().min(1).max(5).optional().describe("Optional 1-5 score"),
    },
  },
  async ({ id, comment, score }) => {
    const { screen } = await api(`/api/studio/screens/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ review: { comment, score }, by: AGENT }),
    });
    return text(brief(screen));
  },
);

server.registerTool(
  "studio_get_screen",
  {
    description: "Return a saved screen as an image so you can look at it (compare before/after, check layout). Pass scale (0.1-1, e.g. 0.5) to shrink large 2x screenshots and save context tokens.",
    inputSchema: {
      id: z.string(),
      scale: z.number().min(0.1).max(1).optional().describe("Downscale factor from 0.1 to 1 (default 1)"),
    },
  },
  async ({ id, scale }) => {
    const { screens } = await api("/api/studio");
    const s = screens.find((x) => x.id === id);
    if (!s) throw new Error("Không tìm thấy màn này");
    const q = scale && scale < 1 ? `?scale=${scale}` : "";
    const res = await requestApi(`/api/studio/image/${id}${q}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = Buffer.from(await res.arrayBuffer()).toString("base64");
    return { content: [{ type: "image", data, mimeType: "image/png" }, ...text(brief(s)).content] };
  },
);

server.registerTool(
  "studio_review_queue",
  {
    description:
      "Read-only UI Lab review queue with statuses, change requests and answers. Save .png, .gif or .html files in UI_LAB_DIR/<project>/<feature>/ (default root ~/Desktop/UI Lab). Avoid folder names starting with . or _. Device prefixes like laptop-01, ipad-01 or phone-01 are optional. _Selected- marks approved files. Agents cannot approve through MCP.",
    inputSchema: {
      scope: z.enum(["open", "done", "all"]).optional().describe("Which list to return (default 'open')"),
      project: z.string().optional().describe("Only one project, e.g. 'Desk'"),
      id: z.string().optional().describe("One task in full, with its approved file names"),
    },
  },
  async ({ scope = "open", project, id }) => {
    const data = await api("/api/mockups");
    const pick = (list) =>
      (list || []).map((t) => ({
        id: t.id,
        name: t.name,
        group: t.group,
        project: t.project,
        status: t.status,
        approvedFiles: t.files.filter((f) => f.approved).map((f) => f.displayName),
        fileCount: t.files.length,
        requests: t.requests,
        answers: t.questions
          .filter((q) => q.pickedIndex !== null || q.customAnswer)
          .map((q) => ({
            question: q.title,
            answer: q.pickedIndex !== null ? q.options[q.pickedIndex]?.label : q.customAnswer,
          })),
      }));
    if (id) {
      const task = pick([...(data.open || []), ...(data.done || [])]).find((t) => t.id === id);
      return task ? text(task) : { ...text(`Không có mockup id ${id}. Gọi studio_review_queue trước.`), isError: true };
    }
    const lists = scope === "done" ? [["Đã xong", data.done]] : scope === "all" ? [["Đang mở", data.open], ["Đã xong", data.done]] : [["Đang mở", data.open]];
    return text(lists.map(([label, list]) => `${label}:\n${compactQueue(pick(list), { project })}`).join("\n\n"));
  },
);

// Chỉ tính các lượt quét thành công, kể cả khi MCP được khởi động lại.
async function firstScan(url, app, scope) {
  const log = await readFile(join(STUDIO_DIR, "log.jsonl"), "utf8").catch(() => "");
  const key = JSON.stringify(url);
  return !log.split("\n").some(line => {
    try {
      if (!line.includes(key)) return false;
      const entry = JSON.parse(line);
      return entry.op === "check" && entry.ok && entry.url === url &&
        (entry.scope ?? null) === (scope ?? null) && (entry.app || "").toLowerCase() === (app || "").toLowerCase();
    } catch {
      return false;
    }
  });
}

server.registerTool(
  "studio_check",
  {
    description:
      "Sau studio_capture, quét URL bằng Impeccable và kiểm điện thoại (vùng bấm, cỡ chữ ô nhập, tràn ngang, chồng chữ, console). Cảnh báo chữ hoặc biểu tượng lệch tâm trong nút và danh hiệu ở từng khổ quét trực tiếp. Gom lỗi nặng trước, báo mật độ riêng. Chỉ localhost hoặc STUDIO_ALLOWED_HOSTS.",
    inputSchema: {
      url: z.string().describe("Trang cần chấm, ví dụ http://localhost:3000/studio"),
      app: z.string().trim().optional().describe("Lọc theo design system của Assistant, Desk, Notes hoặc Prompting"),
      capturedId: z.string().optional().describe("Dùng mật độ đã lưu khi chụp thay cho DOM ban đầu của URL"),
      compareUrl: z.string().optional().describe("URL app thật cùng màn và dữ liệu để so mật độ"),
      screenId: z.string().optional().describe("Mã ảnh app thật cùng trạng thái để so thay cho compareUrl"),
      scope: z.enum(["type", "layout"]).optional().describe("Chỉ xét nhóm chữ (type) hoặc bố cục (layout); bỏ trống = tất cả"),
      limit: z.number().int().min(1).max(100).optional().describe("Số ví dụ tối đa, mặc định 20"),
    },
  },
  async ({ url, scope, limit = 20, app, capturedId, compareUrl, screenId }) => {
    const start = Date.now();
    const allowed = (process.env.STUDIO_ALLOWED_HOSTS || "").split(",").map((h) => h.trim()).filter(Boolean);
    const target = checkTargetUrl(url, allowed);
    const log = (result) => logCheck({
      op: "check", url, app, capturedId, screenId, scope: scope ?? null, by: AGENT, ms: Date.now() - start,
      layoutWarnings: 0, ...result,
    });
    const fail = async (error, errorKind) => {
      await log({ ok: false, error, errorKind, total: null, techErrors: null });
      return { ...text(error), isError: true };
    };
    if (!target.ok) return fail(target.error, "input");
    if (compareUrl && screenId) return fail("Chọn một mốc compareUrl hoặc screenId", "input");
    const compare = compareUrl !== undefined ? checkTargetUrl(compareUrl, allowed) : null;
    if (compare && !compare.ok) return fail(compare.error, "input");
    const cli = findImpeccableCli();
    const browser = findBrowser();
    if (!cli || !browser) {
      const error = !cli
        ? `Chưa có impeccable@${IMPECCABLE_VERSION} trên máy. Chạy một lần design-check của impeccable (hoặc đặt IMPECCABLE_CLI) rồi gọi lại.`
        : "Không tìm thấy Chromium. Đặt IMPECCABLE_BROWSER hoặc STUDIO_CHROMIUM.";
      return fail(error, "runtime");
    }
    try {
      const first = firstScan(url, app, scope);
      const { rows, layout, phone, marks, centerMs } = await detectWithDensity(runDetect({ cli, browser, url: target.url, scope }), {
        url: target.url, app, capturedId, compareUrl: compare?.url, screenId, dir: STUDIO_DIR, browser, allowed, scope,
      });
      const mobile = phone ? [...phoneFindings(phone, scope), ...marksFindings(marks, scope)] : [];
      const { summary, findings, ignored } = analyzeFindings([...rows, ...mobile], {
        url: target.url, limit, app, firstScan: await first, measured: layout.measured,
      });
      const bySeverity = { error: 0, warning: 0, info: 0 };
      for (const { severity } of findings) {
        bySeverity[severity === "error" || severity === "warning" ? severity : "info"]++;
      }
      const total = findings.length;
      await log({ ok: true, findings: total, total, techErrors: total, centerMs, phoneErrors: phone ? mobile.length : null, bySeverity, ignored, layoutWarnings: layout.warnings.length });
      return text([summary, phone ? "" : "Chưa kiểm được điện thoại", capturedId ? "Kỹ thuật quét URL - mật độ theo ảnh " + capturedId : "", layout.text].filter(Boolean).join("\n"));
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      return fail(error, "runtime");
    }
  },
);

await server.connect(new StdioServerTransport());
