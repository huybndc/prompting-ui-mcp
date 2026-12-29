#!/usr/bin/env node
// The one parser for "which catalog patterns did this mockup use", declared in its docs/mockups note:
//   Mẫu đã dùng - Bản 1: bottom-sheet, accordion
//   Mẫu đã dùng - Bản 2: không - <lý do>
//   Cách làm khác - Bản 2: <khác ở đâu>          (only when no version uses another group of patterns)
// One version only: `Mẫu đã dùng: <id, id>`. Used by the send gate, check.py, the review store and the scores.
// CLI: node mcp/patterns.mjs check "<UI Lab task folder>" <docs/mockups dir>...   exit 1 lists what to fix.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const nfc = (s) => String(s ?? "").normalize("NFC");
const USED = /^[\s>*-]*\**Mẫu đã dùng\**(?:\s*-\s*(Bản \d+))?\**\s*:\**\s*(.*)$/i;
const OTHER_WAY = /^[\s>*-]*\**Cách làm khác\**(?:\s*-\s*(Bản \d+))?\**\s*:\**\s*(.*)$/i;
const NONE = /^(?:không|none)(?:\s*-\s*(.*))?$/i;
const words = (s) => nfc(s).split(/\s+/).filter((w) => /\p{L}/u.test(w)).length;
export const versionOf = (name) => nfc(name).match(/(?:^|[^\p{L}])(Bản \d+)(?!\d)/iu)?.[1].replace(/^bản/i, "Bản") ?? null;

export function parseDeclaration(note) {
  const used = new Map(), otherWay = new Map();
  for (const line of nfc(note).split(/\r?\n/)) {
    const u = line.match(USED), o = line.match(OTHER_WAY);
    if (o) otherWay.set(versionOf(o[1] ?? "") ?? "", o[2].trim());
    if (!u) continue;
    const value = u[2].replace(/[`*]/g, "").trim().replace(/\.$/, "");
    const none = value.match(NONE);
    used.set(versionOf(u[1] ?? "") ?? "", none
      ? { ids: [], none: true, reason: (none[1] ?? "").trim() }
      : { ids: [...new Set(value.split(/[,\s]+/).filter(Boolean))], none: false, reason: "" });
  }
  return { used, otherWay };
}

/** id → group. Specimens and kits group by category, layouts by id, so "khác nhóm" is something a machine can tell. */
export function groupsOf(catalog) {
  const g = new Map();
  for (const s of catalog.specimens ?? []) g.set(s.id, `specimen:${s.category}`);
  for (const k of catalog.kits ?? []) if (!g.has(k.id)) g.set(k.id, `kit:${k.category}`);
  for (const l of catalog.layouts ?? []) g.set(l.id, `layout:${l.id}`);
  for (const t of catalog.templates ?? []) if (!g.has(t.id)) g.set(t.id, "gu");
  for (const r of catalog.uiResources ?? []) if (!g.has(r.id)) g.set(r.id, `resource:${r.id}`);
  return g;
}

/** Ids for one file of the task: its own version, or the only declaration there is. A whole-folder event takes all. */
export function idsForFile(declaration, fileName, { wholeTask = false } = {}) {
  const { used } = declaration;
  if (wholeTask) return [...new Set([...used.values()].flatMap((u) => u.ids))];
  const version = versionOf(fileName);
  if (version && used.has(version)) return used.get(version).ids;
  return used.size === 1 && (!version || used.has("")) ? [...used.values()][0].ids : [];
}

export function declarationProblems(note, fileNames, catalog) {
  const { used, otherWay } = parseDeclaration(note);
  const groups = groupsOf(catalog);
  const versions = [...new Set(fileNames.map(versionOf).filter(Boolean))].sort();
  const many = versions.length > 1;
  const out = [];
  for (const v of many ? versions : [""]) {
    const label = v ? `Mẫu đã dùng - ${v}` : "Mẫu đã dùng";
    const u = used.get(v) ?? (many ? undefined : [...used.values()][0]);
    if (!u) { out.push(`thiếu dòng "${label}: <id, id>" (hoặc "${label}: không - <lý do>")`); continue; }
    if (u.none && words(u.reason) < 3) out.push(`"${label}: không" phải kèm lý do, ví dụ "không - catalog không có mẫu biểu đồ nhiệt"`);
    if (!u.none && !u.ids.length) out.push(`"${label}:" đang trống`);
    const unknown = u.ids.filter((id) => !groups.has(id));
    if (unknown.length) out.push(`${label}: không có id ${unknown.join(", ")} trong catalog; tìm lại bằng ui_search`);
  }
  if (many && !out.length) {
    const setOf = (v) => new Set(used.get(v).ids.map((id) => groups.get(id)));
    const distinct = versions.some((v) => {
      const mine = setOf(v), rest = new Set(versions.filter((x) => x !== v).flatMap((x) => [...setOf(x)]));
      return mine.size > 0 && rest.size > 0 && [...mine].every((g) => !rest.has(g));
    });
    const said = versions.some((v) => words(otherWay.get(v)) >= 5);
    if (!distinct && !said) out.push(`${versions.join(" và ")} dùng cùng nhóm mẫu. Đổi một bản sang mẫu nhóm khác (ui_search với explore: true), hoặc ghi "Cách làm khác - ${versions.at(-1)}: <thao tác hay cấu trúc khác ở đâu>"`);
  }
  return out;
}

/** Same rule as the send gate: a note belongs to a task when it names the folder. */
export const noteNames = (note, folder) => {
  const body = nfc(note), name = nfc(folder);
  for (let i = body.indexOf(name); i !== -1; i = body.indexOf(name, i + 1)) if (!/\d/.test(body[i + name.length] ?? "")) return true;
  return false;
};

export function checkTask(dir, docDirs, catalog) {
  const files = readdirSync(dir).filter((f) => /\.(png|gif|html)$/i.test(f) && !/^_old/.test(f));
  const folder = path.basename(dir);
  const notes = docDirs.flatMap((d) => {
    try { return readdirSync(d).filter((f) => f.endsWith(".md")).map((f) => readFileSync(path.join(d, f), "utf8")); } catch { return []; }
  }).filter((n) => noteNames(n, folder));
  if (!notes.length) return [`không có ghi chú docs/mockups nào nhắc tên thư mục "${nfc(folder)}"`];
  // A later note may restate the task; one complete declaration is enough.
  const all = notes.map((n) => declarationProblems(n, files, catalog));
  return all.some((p) => !p.length) ? [] : all.sort((a, b) => a.length - b.length)[0];
}

export const loadCatalog = () => JSON.parse(readFileSync(path.join(HERE, "catalog.json"), "utf8"));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv[2] === "check") {
  const [dir, ...docs] = process.argv.slice(3);
  const problems = checkTask(dir, docs, loadCatalog());
  for (const p of problems) console.log(p);
  process.exitCode = problems.length ? 1 : 0;
}
