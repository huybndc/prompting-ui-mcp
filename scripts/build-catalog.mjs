#!/usr/bin/env node
// Builds mcp/catalog.json from the TS data files so the prompting-catalog MCP runs without Next.js.
// Node strips TS types itself; the hook below only adds ".ts" to extensionless relative imports.
import { allLayouts as rawLayouts, collapseRules } from "../mcp/layouts.mjs";
const layouts = rawLayouts.map(({ source: _source, ...rest }) => rest);
import { behaviorRules } from "../mcp/behavior.mjs";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

registerHooks({
  resolve(specifier, context, next) {
    if (/^\.\.?\//.test(specifier) && !path.extname(specifier) && context.parentURL?.startsWith("file:")) {
      const ts = path.resolve(path.dirname(fileURLToPath(context.parentURL)), `${specifier}.ts`);
      if (existsSync(ts)) return next(pathToFileURL(ts).href, context);
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    // Without "type": "module" in package.json Node guesses the format and prints a warning.
    return url.endsWith(".ts") ? next(url, { ...context, format: "module-typescript" }) : next(url, context);
  },
});

const load = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
const { SPECIMENS } = await load("src/data/specimens.ts");
const { KITS, buildAppPrompt } = await load("src/lib/appkit.ts");
const { DEFAULT_THEME } = await load("src/lib/appkit-theme.ts");
const { DESIGN_TEMPLATES, buildTemplateBrief } = await load("src/data/templates.ts");
const { UI_RESOURCES } = await load("src/data/ui-resources.ts");
const { GU_TASTE } = await load("src/data/gu-taste.ts");

/** id → file, read from the imports and the SPECIMEN_COMPONENTS map in specimens/index.tsx. */
function specimenFiles() {
  const dir = "src/components/specimens";
  const src = readFileSync(path.join(ROOT, dir, "index.tsx"), "utf8");
  const fileOf = new Map(); // imported name → repo-relative file
  for (const [, names, mod] of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']\.\/([^"']+)["']/g)) {
    const file = ["tsx", "ts"].map((ext) => `${dir}/${mod}.${ext}`).find((f) => existsSync(path.join(ROOT, f)));
    if (!file) continue;
    for (const raw of names.split(",")) {
      const name = raw.replace(/^\s*type\s+/, "").split(/\s+as\s+/).pop().trim();
      if (name) fileOf.set(name, file);
    }
  }
  const body = src.match(/SPECIMEN_COMPONENTS[^=]*=\s*\{([\s\S]*?)\n\};/)?.[1] ?? "";
  const byId = new Map();
  const spreads = [];
  for (const line of body.split("\n")) {
    const spread = line.match(/^\s*\.\.\.(\w+)/);
    if (spread) { if (fileOf.has(spread[1])) spreads.push(fileOf.get(spread[1])); continue; }
    const m = line.match(/^\s*(?:"([^"]+)"|([\w-]+))\s*:\s*(\w+)/);
    if (m && fileOf.has(m[3])) byId.set(m[1] ?? m[2], fileOf.get(m[3]));
  }
  // Spread maps (e.g. ...SHADER_BATCH2): the id appears as an object key in the file that exports it.
  const spreadSrc = [...new Set(spreads)].map((f) => [f, readFileSync(path.join(ROOT, f), "utf8")]);
  return (id) => {
    if (byId.has(id)) return byId.get(id);
    const key = new RegExp(`(?:^|[\\s{,])(?:"${id}"|'${id}'${/^\w+$/.test(id) ? `|${id}` : ""})\\s*:`, "m");
    return spreadSrc.find(([, text]) => key.test(text))?.[0] ?? null;
  };
}

const fileFor = specimenFiles();
const specimens = SPECIMENS.map((s) => ({
  id: s.id, name: s.name, nameVi: s.nameVi, category: s.category, scope: s.scope, layer: s.layer,
  tier: s.tier, devices: s.devices, keywords: s.keywords, spec: s.spec, promptSnippet: s.promptSnippet, description: s.description,
  collapse: collapseRules[s.id], behavior: behaviorRules[s.id], codePath: fileFor(s.id),
}));
const kits = KITS.map((k) => ({
  id: k.id, name: k.name, category: k.category, platform: k.platform, aliases: k.aliases, useWhen: k.useWhen, ...(k.uses ? { uses: k.uses } : {}),
  screens: k.screens.map((sc) => ({ name: sc.name, blocks: sc.blocks.map((b) => ({ type: b.type, props: b.props })) })),
  collapse: collapseRules[k.id], brief: buildAppPrompt(k, DEFAULT_THEME),
}));
// Rich gu (GU_TASTE) carry their taste so ui_search can find them and ui_get can show the contract.
const templates = DESIGN_TEMPLATES.map((t) => ({
  id: t.id, name: t.name, tagline: t.tagline, brief: buildTemplateBrief(t),
  ...(GU_TASTE[t.id] ? { vibe: t.vibe, specimens: t.specimens, taste: GU_TASTE[t.id] } : {}),
}));

const catalog = {
  meta: {
    counts: { layouts: layouts.length, specimens: specimens.length, kits: kits.length, templates: templates.length, uiResources: UI_RESOURCES.length },
  },
  // No glossary: no MCP tool reads it (removed 29/11; the app keeps src/data/glossary.ts).
  layouts, specimens, kits, templates, uiResources: UI_RESOURCES,
};

// No timestamp: the same data gives the same bytes, so `npm test` (pretest) leaves git clean
// and two public exports of one commit have the same tree.
const out = path.join(ROOT, "mcp", "catalog.json");
const body = `${JSON.stringify(catalog, null, 1)}\n`;
let unchanged = false;
try { unchanged = readFileSync(out, "utf8") === body; } catch { /* first build */ }
if (!unchanged) writeFileSync(out, body);
const unknownRules = Object.keys(behaviorRules).filter((id) => !SPECIMENS.some((s) => s.id === id));
if (unknownRules.length) throw new Error(`behavior.mjs: không có mẫu ${unknownRules.join(", ")}`);
const missing = specimens.filter((s) => !s.codePath).map((s) => s.id);
console.log(`mcp/catalog.json ${unchanged ? "không đổi" : "đã ghi"}: ${JSON.stringify(catalog.meta.counts)}${missing.length ? `; codePath trống: ${missing.join(", ")}` : ""}`);
