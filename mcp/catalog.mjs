#!/usr/bin/env node
// prompting-catalog: stdio MCP that looks up layouts, specimens, App Kits and UI resources (ui_get also answers old template ids).
// Reads only mcp/catalog.json (built by `npm run catalog`); no HTTP and no TypeScript at runtime,
// so it works with :3000 off and on a remote host.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { recommend, reviewWeights } from "./recommend.mjs";
import { KINDS, isBroadLayoutQuery, isKnownGap, kitWithBase, lessUsedPeer, otherKinds, parseUsageCounts, searchAll, storedMatches } from "./search.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CATALOG = JSON.parse(readFileSync(path.join(HERE, "catalog.json"), "utf8"));
// Default is the repo's own .studio (not the caller's cwd), so logs land in one place on every machine.
const STUDIO_DIR = process.env.STUDIO_DIR || path.join(HERE, "..", ".studio");
const AGENT = process.env.STUDIO_AGENT_NAME || "agent";
const HINT = "Đọc codePath để chép cách làm; dán promptSnippet vào spec.";
const BEHAVIOR_HINT = "Có mục behavior: chép nguyên các câu đó vào spec và làm đủ, kể cả khi mã mẫu ở codePath chưa làm.";
const GU_HINT = "Chép 5 dòng 'Hợp đồng gu' trong brief vào spec trước khi dựng. Ghép thêm specimen (taste.mix) thì gu giữ màu, chữ, bố cục và luật cứng; specimen chỉ góp đúng phần ghi ở gives, không mang màu riêng vào. Phá luật cứng thì nói lý do trong báo cáo.";

let usageCache = { at: 0, counts: new Map() };
function getUsageCounts() {
  const now = Date.now();
  if (now - usageCache.at < 60_000) return usageCache.counts;
  try {
    const text = readFileSync(path.join(STUDIO_DIR, "log.jsonl"), "utf8");
    usageCache = { at: now, counts: parseUsageCounts(text, now) };
  } catch {
    usageCache = { at: now, counts: new Map() };
  }
  return usageCache.counts;
}

let reviewCache = { at: 0, weights: new Map() };
/** Reviews change a few times a day, so a minute-old answer is fine. A broken store must not break search. */
async function getReviewWeights() {
  if (Date.now() - reviewCache.at >= 60_000) {
    reviewCache = { at: Date.now(), weights: await reviewWeights(CATALOG).catch(() => new Map()) };
  }
  return reviewCache.weights;
}

function log(entry) {
  try {
    mkdirSync(STUDIO_DIR, { recursive: true });
    appendFileSync(path.join(STUDIO_DIR, "log.jsonl"), `${JSON.stringify({ at: new Date().toISOString(), op: "catalog", ...entry, by: AGENT })}\n`);
    if (entry.ok && (entry.tool === "ui_get" || entry.tool === "ui_kit")) {
      const { counts } = usageCache;
      counts.set(entry.id, (counts.get(entry.id) ?? 0) + 1);
    }
  } catch {
    // Logging must never break a lookup.
  }
}

// Compact JSON without empty props: indentation and unused "" slots were ~half of a ui_kit answer.
const json = (v) => JSON.stringify(v, (_k, x) => (x === "" ? undefined : x));
const ok = (text) => ({ content: [{ type: "text", text }] });
const fail = (text) => ({ content: [{ type: "text", text }], isError: true });

/** Runs a tool body and logs {tool, query|id, ok, ms}. */
function logged(tool, key, run) {
  return async (args) => {
    const start = Date.now();
    let result;
    try {
      result = await run(args);
    } catch (err) {
      result = fail(`Lỗi khi tra catalog: ${err instanceof Error ? err.message : String(err)}`);
    }
    // `_count` (ui_search hits) goes to the log only, so misses can be measured; never sent to the agent.
    const { _count, ...sent } = result;
    log({ tool, [key]: args[key], ok: !result.isError,
      ...(_count === undefined ? {} : { count: _count, kind: args.kind, explore: args.explore }),
      ms: Date.now() - start });
    return sent;
  };
}


/** `id | name | nameVi | kind`; kits/resources put their short Vietnamese label in the third column. */
function line(kind, item, hint = "") {
  const third = kind === "kit" ? `${item.category}, ${item.screens.length} màn`
    : kind === "resource" ? item.use
    : kind === "gu" ? item.tagline : item.nameVi + hint;
  return `${item.id} | ${item.name} | ${third} | ${kind}`;
}

/** Paths an agent can open from any folder. A file this copy does not ship is dropped, so nobody is sent to a missing one. */
function localFiles(resource) {
  return Object.fromEntries(["codePath", "exampleImage", "exampleCode"].filter((key) => resource[key]).map((key) => {
    const file = path.resolve(HERE, "..", resource[key]);
    return [key, existsSync(file) ? file : undefined];
  }));
}

const server = new McpServer(
  { name: "prompting-catalog", version: "1.1.0" },
  {
    instructions:
      "Tra một mẫu layout trước để giữ ngân sách mật độ, rồi mới tra khối lẻ. Chưa có gu thì ui_search kind 'gu' theo loại app, ui_get(id) rồi chốt hợp đồng gu. Khi cần hướng tiếp cận mới hoặc làm Bản 2 khác lối mòn, gọi ui_search với explore: true để ưu tiên các mẫu ít dùng/chưa mở trong kho. Dùng ui_search theo tên màn (kind layout) hoặc cảm giác và ui_get(id) để xem phần nên gập và thao tác phải giữ ngoài. Với specimen, đọc codePath và dùng promptSnippet. Dùng ui_kit(id) lấy màn, khối và brief 4 lớp cho cả app. Sau khi làm UI, chuyển sang prompting-studio (studio_capture, studio_check).",
  },
);

server.registerTool(
  "ui_search",
  {
    description:
      "Tra layout trước để giữ ngân sách mật độ, rồi tìm khối lẻ (specimen, App Kit, nguồn UI) bằng cảm giác tiếng Việt hoặc thuật ngữ tiếng Anh. Đặt explore=true để ưu tiên các mẫu ít dùng, tránh lặp lối mòn. Không cần bật Prompting. Gọi trước khi tự đặt tên hay tự làm hiệu ứng/màn hình. Mỗi kết quả một dòng: id | name | nameVi | kind.",
    inputSchema: {
      query: z.string().min(1).describe("Ví dụ: 'nảy', 'trượt dưới', 'kính mờ', 'dashboard'"),
      kind: z.enum(KINDS).optional().describe("Chỉ tìm một loại; bỏ trống = tất cả"),
      limit: z.number().int().min(1).max(50).optional().describe("Số dòng tối đa, mặc định 8"),
      explore: z.boolean().optional().describe("Bỏ trống để gợi ý một mẫu cùng thao tác ở vị trí 2. true ưu tiên mẫu ít mở, giữ tìm đích danh. false giữ hạng gốc."),
    },
  },
  logged("ui_search", "query", async ({ query, kind, limit = 8, explore }) => {
    const usageCounts = explore === false ? undefined : getUsageCounts();
    const hint = isBroadLayoutQuery(query) ? " - Hãy thêm tên màn, ví dụ 'chat gọn' hoặc 'dashboard tối giản'" : "";
    const results = searchAll(query, CATALOG, { kind, limit, explore, usageCounts, reviewWeights: await getReviewWeights() });
    const lines = results.map(({ kind, item, action }, i) =>
      line(kind, item, action ? ` - ${action} (ít mở)` : i === 0 && kind === "layout" ? hint : ""));
    const stored = lines.length ? [] : storedMatches(query, CATALOG).slice(0, 3);
    const others = lines.length ? [] : otherKinds(query, CATALOG, kind);
    const res = ok(lines.length ? lines.join("\n") : others.length ? `Không có ${kind} cho "${query}", nhưng loại khác có:\n${others.map((r) => line(r.kind, r.item)).join("\n")}` : stored.length ? `Không có mẫu chính nào cho "${query}". Gần nhất trong kho lưu (ít trau chuốt hơn, ui_get vẫn mở được): ${stored.map((x) => `${x.id} (${x.name})`).join(", ")}.` : isKnownGap(query) ? `Catalog không có mẫu cho "${query}". Tìm từ khác cũng không ra; tự làm và ghi rõ là không dùng mẫu.` : `Không thấy mục nào khớp "${query}". Thử lại một lần bằng từ hẹp hơn (tiếng Việt hoặc tiếng Anh) hoặc bỏ kind; vẫn không có thì nói rõ là không có mẫu, đừng trình bày như mẫu có thật.`);
    return { ...res, _count: results.length };
  }),
);

server.registerTool("ui_recommend", {description:"ĐANG THỬ: 2 mẫu thường dùng + 2 thử mới theo việc, số mở/duyệt 30 ngày; không thay ui_get.", inputSchema:{query:z.string().min(1)}},logged("ui_recommend","query",async ({query})=>{const r=await recommend(query,{catalog:CATALOG});return ok(json({query:r.query,trial:true,components:r.components,unlinkedApprovals:r.unlinkedApprovals}))}));

server.registerTool(
  "ui_get",
  {
    description: "Lấy mẫu theo id từ ui_search. Layout có ngân sách mật độ, cách gom nút phụ, khi nào nên gập và thứ bắt buộc giữ bên ngoài. Specimen có spec, promptSnippet và codePath. Gu có hợp đồng 5 dòng (màu, chữ, bố cục, chuyển động, luật cứng) để chốt trước khi dựng. Cũng trả mẫu tầng kho (tier archive) mà ui_search không liệt kê.",
    inputSchema: { id: z.string().min(1) },
  },
  logged("ui_get", "id", ({ id }) => {
    const layout = CATALOG.layouts.find((l) => l.id === id);
    if (layout) return ok(json({ kind: "layout", ...layout }));
    const specimen = CATALOG.specimens.find((s) => s.id === id);
    if (specimen) {
      const peer = lessUsedPeer(specimen, CATALOG, getUsageCounts());
      const peerNote = peer ? `\n${peer.action}? Thử ${peer.item.id} - ${peer.item.nameVi}.` : "";
      return ok(`${json({ kind: "specimen", ...specimen })}\n\n${HINT}${specimen.behavior ? ` ${BEHAVIOR_HINT}` : ""}${peerNote}`);
    }
    const kit = CATALOG.kits.find((k) => k.id === id);
    if (kit) {
      const summary = { kind: "kit", id: kit.id, name: kit.name, category: kit.category, platform: kit.platform, useWhen: kit.useWhen, collapse: kit.collapse, screens: kit.screens.map((s) => s.name) };
      return ok(`${json(summary)}\n\nGọi ui_kit("${id}") để lấy khối của từng màn.`);
    }
    const template = CATALOG.templates.find((t) => t.id === id);
    if (template) return ok(template.taste ? `${json({ kind: "gu", ...template })}\n\n${GU_HINT}` : json({ kind: "template", ...template }));
    const resource = CATALOG.uiResources.find((r) => r.id === id);
    if (resource) return ok(json({ kind: "resource", ...resource, ...localFiles(resource) }));
    return fail(`Không có mẫu id ${id}. Gọi ui_search trước.`);
  }),
);

server.registerTool(
  "ui_kit",
  {
    description: "Lấy một App Kit (app mẫu) dạng JSON: các màn, khối (type, props) và brief 4 lớp để dựng lại. Kit có `uses` được thêm màn nền tảng (đăng nhập, cài đặt, thông báo, trả phí, trạng thái) ở cuối, đánh dấu `from`.",
    inputSchema: { id: z.string().min(1).describe("id kit, lấy từ ui_search với kind 'kit'") },
  },
  logged("ui_kit", "id", ({ id }) => {
    const kit = CATALOG.kits.find((k) => k.id === id);
    if (!kit) return fail(`Không có App Kit id ${id}. Gọi ui_search với kind "kit" trước. Các id: ${CATALOG.kits.map((k) => k.id).join(", ")}`);
    return ok(json(kitWithBase(kit, CATALOG.kits)));
  }),
);

await server.connect(new StdioServerTransport());
