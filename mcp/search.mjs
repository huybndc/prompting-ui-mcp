// Search shared by mcp/catalog.mjs and its tests. `normalize` and the specimen scoring are copied from
// src/data/specimens.ts so the MCP never loads TypeScript at runtime (keep them in sync;
// src/lib/catalog.test.ts compares both on sample queries). tests/agent-coverage.test.ts is the
// "agent types X, gets the right sample" bar for searchAll.

/** Strip Vietnamese diacritics so "nay" matches "nảy". */
export function normalize(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .trim();
}

function containsWord(hay, needle) {
  let i = hay.indexOf(needle);
  while (i !== -1) {
    const before = i === 0 ? " " : hay[i - 1];
    const after = i + needle.length >= hay.length ? " " : hay[i + needle.length];
    if (!/[\p{L}\p{N}]/u.test(before) && !/[\p{L}\p{N}]/u.test(after)) return true;
    i = hay.indexOf(needle, i + 1);
  }
  return false;
}

/** Same word, or a short inflection of it ("card"/"cards"); "check" must not match "checkout". */
function nearWord(t, w) {
  if (t === w) return true;
  if (t.length < 4 || w.length < 4) return false;
  const [short, long] = t.length <= w.length ? [t, w] : [w, t];
  return long.startsWith(short) && long.length - short.length <= 2;
}

/** Words that say "a screen" but not which one: they must not decide a match. Same list in src/data/specimens.ts. */
const SPECIMEN_STOP = new Set([
  "toi", "muon", "cho", "cai", "mot", "khi", "nhu", "hieu", "ung", "thi", "no",
  "page", "screen", "ui", "with", "the", "a", "an", "of", "for", "trang", "man", "hinh",
  // Vietnamese filler: "xyzqq không có" must not match on "không" + "có" alone.
  "khong", "co", "la", "de", "duoc", "va", "cua", "cac", "nhung", "voi",
]);

export function scoreSpecimens(query, list) {
  const q = normalize(query);
  if (!q) return list.map((s) => ({ item: s, score: 0 }));
  const phrases = [
    ["bat len", "nay"], ["dan hoi", "spring"], ["rung nhe", "lac loi"],
    ["nhap nhay", "pulse"], ["lam mo phia sau", "mo nen"], ["kinh mo", "glassmorphism"],
    ["keo tu day", "bottom sheet"], ["truot tu duoi", "bottom sheet"],
    ["giu nguyen tren cung", "sticky header"], ["ghim dau trang", "sticky header"],
    ["cho du lieu", "skeleton"], ["khung cho", "skeleton"], ["luu tu dong", "autosave"],
    ["dialog", "modal"], ["alert", "toast"], ["badge", "pill"],
    ["sparkline", "chart"], ["summary chart", "chart"], ["textarea", "input"],
    ["keyboard shortcut", "command palette"],
  ];
  const aliases = phrases.filter(([phrase]) => containsWord(q, phrase));
  const tokens = q.split(/[^a-z0-9]+/).filter((t) => t && !SPECIMEN_STOP.has(t));
  return list
    .map((s) => {
      const hay = normalize([s.name, s.nameVi, s.id, s.spec, ...s.keywords].join(" | "));
      const kw = s.keywords.map(normalize);
      let score = 0;
      if (kw.some((k) => k === q)) score += 10;
      if (kw.some((k) => k.includes(q))) score += 5;
      if (normalize(s.name).includes(q)) score += 6;
      if (aliases.some(([, alias]) => hay.includes(alias))) score += 12;
      const words = [...new Set(hay.split(/[^a-z0-9]+/))];
      const hits = tokens.filter((t) => words.some((w) => nearWord(t, w))).length;
      if (hits && hits >= Math.ceil(tokens.length * 0.5)) score += 4 * hits / tokens.length;
      const exactAlias = aliases.some(([phrase, alias]) => q === phrase && hay.includes(alias));
      return { item: s, score, exactAlias };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
}

export function searchSpecimens(query, list) {
  if (!normalize(query)) return list;
  return scoreSpecimens(query, list).map((x) => x.item);
}

// ---- Kits, resources ----

/** Multi-word ways to name a screen, folded to one token before matching. Normalized (no diacritics). */
const SCREEN_PHRASES = [
  ["sign in", "login"], ["log in", "login"], ["sign up", "login"], ["dang nhap", "login"], ["dang ky", "login"],
  ["gio hang", "cart"], ["thanh toan", "checkout"], ["bang dieu khien", "dashboard"], ["cai dat", "settings"],
  ["ho so", "profile"], ["ban do", "map"], ["data table", "table"], ["lich hen", "appointment"],
  ["nghe nhac", "music"], ["ghi chu", "note"], ["tin nhan", "chat"], ["danh sach", "list"],
];

/** English (and short Vietnamese) screen words → words that appear in kit screen names or block types. */
const SCREEN_WORDS = {
  login: ["login", "dang nhap"], register: ["login", "dang ky"],
  pricing: ["price", "paywall"], price: ["price", "paywall"], plans: ["price"], paywall: ["paywall"],
  upgrade: ["paywall", "nang cap"], subscription: ["paywall"],
  dashboard: ["kpis", "chart", "tong quan"], overview: ["tong quan", "kpis"], analytics: ["chart", "kpis", "bao cao"],
  chart: ["chart", "bao cao"], charts: ["chart", "bao cao"], report: ["bao cao", "report"], kpi: ["kpis"],
  settings: ["settings", "cai dat"], preferences: ["settings"],
  onboarding: ["onboarding", "gioi thieu"], walkthrough: ["onboarding"], intro: ["onboarding"],
  kanban: ["kanban"], calendar: ["month cal", "lich thang", "slot picker"], schedule: ["slot picker", "lich thang"],
  checkout: ["cart", "gio hang"], cart: ["cart", "gio hang"], basket: ["cart"], shopping: ["cart", "cua hang"],
  profile: ["profile", "ho so"], account: ["profile", "ho so"],
  chat: ["chat"], messaging: ["chat"], messages: ["chat", "tin nhan"],
  music: ["player", "playlist", "nghe nhac"], player: ["player", "dang phat"], video: ["player", "xem video"],
  map: ["map", "ban do"], tracking: ["order tracking", "theo doi don"],
  table: ["table", "dense table"],
  landing: ["landing", "hero"], hero: ["hero"], homepage: ["hero", "trang chu"],
  flashcard: ["flashcard"], quiz: ["quiz"], exam: ["exam", "de thi"],
  booking: ["booking", "dat lich", "slot picker"], appointment: ["appointments", "lich hen"],
  transaction: ["giao dich"], transactions: ["giao dich"], wallet: ["balance"],
  note: ["note", "ghi chu"], notes: ["note", "ghi chu"], editor: ["note editor", "soan thao"],
  feed: ["post", "bang tin"], approval: ["approval"], workout: ["workout log"], habit: ["habits"],
  navbar: ["nav mega", "nav mobile"], navigation: ["nav mega", "nav mobile"], footer: ["foot"],
  list: ["list", "table", "danh sach"], dialog: ["modal", "sheet"], alert: ["toast", "banner", "thong bao"],
  badge: ["pill", "status"], sparkline: ["chart", "kpis"], reader: ["note", "article"],
  shop: ["cart", "cua hang", "price"],
};

const SCREEN_STOP = new Set(["page", "screen", "view", "ui", "app", "with", "the", "a", "an", "of", "for", "to", "and",
  "trang", "man", "hinh", "giao", "dien", "cua", "va", "khong", "co", "la", "de", "duoc", "cac", "nhung", "voi", "cho"]);

/** "monthCal" → "month cal" so block types read like words. */
const splitCamel = (s) => s.replace(/([a-z])([A-Z])/g, "$1 $2");

function screenTokens(q) {
  let folded = q;
  for (const [phrase, token] of SCREEN_PHRASES) if (containsWord(folded, phrase)) folded = folded.replace(phrase, token);
  return folded.split(/[^a-z0-9]+/).filter((t) => t && !SCREEN_STOP.has(t));
}

/** Score items by how many query words (or their screen synonyms) they contain. */
function scoreText(query, list, textOf) {
  const q = normalize(query);
  if (!q) return list.map((item) => ({ item, score: 0 }));
  const tokens = screenTokens(q);
  return list
    .map((item) => {
      const hay = normalize(splitCamel(textOf(item)));
      const words = [...new Set(hay.split(/[^a-z0-9]+/))];
      const hits = tokens.filter((t) => words.some((w) => nearWord(t, w)) || (SCREEN_WORDS[t] ?? []).some((s) => containsWord(hay, s))).length;
      let score = hay.includes(q) ? 10 : 0;
      if (tokens.length && hits >= Math.ceil(tokens.length * 0.5)) score += 8 * hits / tokens.length;
      return { item, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
}

// Plain templates are not searched since the Template tab became App Kit Gu; ui_get still answers their ids.
// Only rich gu (with `taste`, trial 14/12) are searched, last in KINDS so ties go to kits and specimens.
export const KINDS = ["specimen", "kit", "resource", "layout", "gu"];

/** Words agents use for a platform ("iphone app tab bar") that kit data never spells out. */
const PLATFORM_WORDS = { phone: "mobile iphone ios android tab bar dien thoai", web: "website desktop browser" };

const kitText = (k) => [k.id, k.name, k.category, k.platform, PLATFORM_WORDS[k.platform] ?? "", ...(k.aliases ?? []), k.useWhen ?? "",
  ...k.screens.flatMap((s) => [s.name, ...(s.blocks ?? []).map((b) => b.type)])].join(" | ");

/** A query naming a whole app or screen ("live transcript subtitles") should rank the kit above specimens. */
const ALIAS_BONUS = 12;
const SHARED_LOOSE = 0.3;

function scoreKits(query, kits) {
  const tokens = screenTokens(normalize(query));
  const named = (k) => (k.aliases ?? []).some((a) => {
    const words = screenTokens(normalize(a));
    return words.length > 0 && words.every((w) => tokens.some((t) => nearWord(t, w)));
  });
  const base = new Map(scoreText(query, kits, kitText).map((x) => [x.item, x.score]));
  // Base kits (named in another kit's `uses`) hold every common screen, so loose word overlap
  // ("thông báo lỗi" = a toast) would put both on top; they lead only when an alias or screen name matches.
  const shared = new Set(kits.flatMap((k) => k.uses ?? []));
  const scoreOf = (item) => {
    const s = base.get(item) ?? 0;
    if (named(item)) return s + ALIAS_BONUS;
    return shared.has(item.id) && s < 10 ? s * SHARED_LOOSE : s;
  };
  return kits
    .map((item) => ({ item, score: scoreOf(item) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
}
const guText = (t) => [t.id, t.name, t.tagline, t.vibe ?? "", ...t.taste.aliases, t.taste.useFor].join(" | ");
const resourceText = (r) => [r.id, r.name, r.use, ...(r.vocabulary ?? [])].join(" | ");

// Only whole phrases indicate layout intent. In particular, "tôi" alone is a filler,
// while "tối giản" is meaningful. Keep the old token and alias scoring for other kinds.
const layoutWords = (text) => normalize(text).replace(/[^a-z0-9]+/g, " ").trim();
const DENSITY = /\b(gon gang|gon|toi gian|it chu|minimalist|minimal|compact|bo cuc|layout)\b/g;

export function isBroadLayoutQuery(query) {
  const q = layoutWords(query);
  const rest = q.replace(DENSITY, "");
  return rest !== q && !rest.split(" ").some(t => t && !SCREEN_STOP.has(t) && !SPECIMEN_STOP.has(t));
}

function scoreLayouts(query, layouts) {
  const q = layoutWords(query);
  if (!q) return [];
  const broad = isBroadLayoutQuery(q);
  const density = q.replace(DENSITY, "") !== q;
  return layouts.flatMap(item => {
    const names = [item.id, item.name, item.nameVi, ...item.aliases].map(layoutWords);
    // Prefer a named screen. A mention in a longer kit query stays below a full kit alias.
    if (names.some(name => containsWord(q, name))) {
      const exact = names.includes(q);
      return [{ item, score: exact ? 2 * ALIAS_BONUS + 1 : density ? 2 * ALIAS_BONUS : ALIAS_BONUS }];
    }
    return broad ? [{ item, score: 2 * ALIAS_BONUS }] : [];
  });
}

function searchable(kind, catalog) {
  if (kind === "specimen") return (catalog.specimens ?? []).filter(s => s.tier !== "archive");
  if (kind === "layout") return catalog.layouts ?? [];
  if (kind === "kit") return catalog.kits ?? [];
  if (kind === "gu") return (catalog.templates ?? []).filter(t => t.taste);
  return catalog.uiResources ?? [];
}

function scoreKind(kind, query, catalog) {
  const items = searchable(kind, catalog);
  if (kind === "specimen") return scoreSpecimens(query, items);
  if (kind === "layout") return scoreLayouts(query, items);
  if (kind === "kit") return scoreKits(query, items);
  return scoreText(query, items, kind === "gu" ? guText : resourceText);
}

/** Count ui_get/ui_kit opens per id within a rolling window (default 30 days). */
export function parseUsageCounts(logText, nowMs = Date.now(), windowDays = 30) {
  const counts = new Map();
  if (!logText) return counts;
  const cutoff = nowMs - windowDays * 86400_000;
  for (const raw of logText.split("\n")) {
    if (!raw) continue;
    try {
      const e = JSON.parse(raw);
      if ((e.tool !== "ui_get" && e.tool !== "ui_kit") || e.ok === false || typeof e.id !== "string") continue;
      const at = Date.parse(e.at);
      if (!Number.isFinite(at) || at < cutoff || at > nowMs) continue;
      counts.set(e.id, (counts.get(e.id) || 0) + 1);
    } catch {
      // Ignore malformed lines.
    }
  }
  return counts;
}

// Group by the interaction a user needs, never by the broad gallery category.
// "disclosure" is a keyword of accordion, not a separate catalog ID.
export const PEER_GROUPS = [
  { action: "Thu gọn nội dung", ids: ["accordion", "collapsible-sidebar"] },
  { action: "Chuyển chế độ xem", ids: ["segmented-control", "sliding-tabs", "glow-rail-tabs"] },
  { action: "Mở bảng thao tác", ids: ["bottom-sheet", "action-sheet", "slide-over-drawer", "popover"] },
  { action: "Mở menu lệnh", ids: ["dropdown-menu", "context-menu", "split-button"] },
  { action: "Hiện tiến độ", ids: ["progress-bar", "progress-ring"] },
  { action: "Báo kết quả", ids: ["toast-notification", "undo-toast"] },
  { action: "Xác nhận thao tác", ids: ["confirm-popover", "hold-to-delete"] },
  { action: "Vuốt qua từng thẻ", ids: ["scroll-snap", "edge-fade-carousel"] },
];
const FAMILIAR_OPENS = 3;

// ui_get can suggest a less frequent peer. Auto search reserves #2 only for a fresh one.
export function lessUsedPeer(specimen, catalog, counts) {
  const opens = counts?.get(specimen.id) ?? 0;
  if (opens < FAMILIAR_OPENS || specimen.tier === "archive") return null;
  const group = PEER_GROUPS.find(g => g.ids.includes(specimen.id));
  if (!group) return null;
  let best = null;
  for (const id of group.ids) {
    const n = counts.get(id) ?? 0;
    if (n >= (best?.opens ?? opens)) continue;
    const item = catalog.specimens.find(s => s.id === id && s.tier !== "archive");
    if (item) best = { item, opens: n, action: group.action };
  }
  return best;
}

const aliasesOf = item => item.keywords ?? item.aliases ?? item.taste?.aliases ?? [];
const namesOf = item => [item.id, item.name, item.nameVi, ...aliasesOf(item)].filter(Boolean);

// Relax only a complete miss. Keep accents for evidence ("nổi" and "nối" differ)
// but use the normal search stop lists. Count distinct items, not occurrences.
const phraseWords = text => text.normalize("NFC").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
function contentWords(words) {
  return new Set(words.filter(word => {
    const key = normalize(word);
    return !SPECIMEN_STOP.has(key) && !SCREEN_STOP.has(key);
  }));
}

function longQueryMatches(query, catalog, kind) {
  const words = phraseWords(query);
  const tokens = contentWords(words);
  if (tokens.size < 4) return [];
  const phrase = " " + words.join(" ") + " ";
  const frequency = new Map();
  const entries = KINDS.flatMap(k => searchable(k, catalog).map(item => ({ kind: k, item })));
  const matches = [];
  for (const entry of entries) {
    const names = namesOf(entry.item).map(phraseWords);
    const hits = [...contentWords(names.flat())].filter(t => tokens.has(t));
    for (const t of hits) frequency.set(t, (frequency.get(t) ?? 0) + 1);
    if (hits.length < 2 || (kind && kind !== entry.kind)) continue;
    const exact = names.some(n => contentWords(n).size >= 2 && phrase.includes(" " + n.join(" ") + " "));
    matches.push({ entry, hits, exact });
  }
  return matches.flatMap(({ entry, hits, exact }) => {
    if (!exact && !hits.some(t => frequency.get(t) === 1)) return [];
    // A whole phrase leads. Break ties by how distinctive the matched words are.
    const specificity = hits.reduce((sum, t) => sum + Math.log(entries.length / frequency.get(t)), 0);
    return [{ ...entry, score: Number(exact) + specificity / (tokens.size * Math.log1p(entries.length)) }];
  });
}

// ID beats name, name beats alias. Within each tier the original relevance order is stable.
function exploreTier({ item, exactAlias }, query, counts) {
  if (normalize(item.id) === query) return 0;
  if ([item.name, item.nameVi].some(n => n && normalize(n) === query)) return 1;
  if (exactAlias || aliasesOf(item).some(a => normalize(a) === query)) return 2;
  return (counts?.get(item.id) ?? 0) < FAMILIAR_OPENS ? 3 : 4;
}

const GENERIC_ID_WORDS = new Set([
  "card", "panel", "button", "bar", "row", "item", "box", "section", "form", "input",
  "list", "menu", "status", "text", "image", "icon", "header", "footer", "dark", "light",
  "compact", "minimal", "smooth", "inline", "floating", "desktop", "mobile", "app",
  "view", "page", "screen", "layout", "base", "web", "phone", "group", "grid", "mode",
  "state", "style", "theme", "color", "size", "type", "action", "control", "custom",
  "simple", "quick", "smart", "auto", "live", "real", "full", "mini", "micro", "mega", "empty",
]);

/**
 * Fallback when normal search misses (e.g. "popover widget panel" or "outline tree collapsible"):
 * keep items whose core ID or rare name token appears explicitly in the query.
 */
function partialNameMatches(query, catalog, kind) {
  const q = normalize(query);
  const qWords = q.split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !SPECIMEN_STOP.has(w) && !SCREEN_STOP.has(w));
  if (!qWords.length) return [];
  const qSet = new Set(qWords);
  const entries = KINDS.flatMap(k => searchable(k, catalog).map(item => ({ kind: k, item })));

  const idTokensOf = item => {
    const raw = [item.id, item.name].filter(Boolean).join(" ");
    return [...new Set(
      normalize(raw).split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !SPECIMEN_STOP.has(w) && !SCREEN_STOP.has(w) && !GENERIC_ID_WORDS.has(w)),
    )];
  };

  const freq = new Map();
  const entryTokens = entries.map(entry => {
    const toks = idTokensOf(entry.item);
    for (const t of toks) freq.set(t, (freq.get(t) ?? 0) + 1);
    return { entry, toks };
  });

  const out = [];
  for (const { entry, toks } of entryTokens) {
    if (kind && kind !== entry.kind) continue;
    const normId = normalize(entry.item.id).replace(/-/g, " ");
    const idParts = normId.split(" ").filter(w => w.length >= 3 && !GENERIC_ID_WORDS.has(w));
    const wholeIdHit = idParts.length > 0 && containsWord(q, normId);
    const rareHits = toks.filter(t => (qSet.has(t) || [...qSet].some(qw => nearWord(qw, t))) && (freq.get(t) ?? 99) <= 6);
    if (!wholeIdHit && !rareHits.length) continue;
    const rarity = rareHits.reduce((sum, t) => sum + Math.log(entries.length / (freq.get(t) || 1)), 0);
    const score = (wholeIdHit ? 10 : 0) + rarity;
    out.push({ ...entry, score });
  }
  return out;
}

/**
 * Real searches that came back empty in the log (tests/search-misses.test.ts holds them all). Used only after
 * every ranking missed, except `always` rows, where the words used to match something with another job.
 * An empty list means the catalog has no such pattern and ui_search says so instead of asking for another word.
 */
const INTENTS = [
  [["keyboard", "keyboard shortcuts", "phim tat"], ["command-palette"]],
  [["autocomplete", "suggestion input", "goi y khi go"], ["multi-select-combobox", "command-palette"]],
  [["button feedback", "phan hoi khi bam"], ["tactile-press", "loading-button-morph"]],
  [["passcode", "lock screen"], ["otp-input"]],
  [["remember me", "ghi nho dang nhap"], ["checkbox-draw", "base-web"]],
  [["paste import", "import preview"], ["file-dropzone", "files"]],
  [["nut noi", "so do khai niem"], ["mind-map"]],
  [["interactive tutorial", "huong dan tung buoc"], ["coachmark-tour", "step-wizard"]],
  [["prompt box"], ["layout-task", "chat"]],
  [["thanh tien do"], ["progress-bar", "status-pulse"]],
  [["quota", "han muc"], ["progress-bar", "progress-ring"]],
  [["cuoc tro chuyen song song", "deck columns"], ["split-pane", "grouped-board"]],
  [["truoc chuyen di"], ["travel", "tasks"]],
  [["subtle pattern"], ["noise-grain", "flickering-grid"]],
  [["options", "tuy chon"], ["dropdown-menu", "radio-bounce"]],
  [["thinking", "typing", "ai dang nghi"], ["typewriter-stream", "status-pulse"]],
  [["unread", "digest", "chua doc"], ["mail", "layout-kit-mail", "base-web"]],
  [["library", "thu vien bai hoc"], ["study", "layout-kit-study"]],
  [["premium", "gu phong cach"], ["braun-silver", "notion", "vscode-desk"]],
  [["settings", "cai dat"], ["layout-kit-base-web", "layout-kit-base-phone"]],
  [["hero", "gioi thieu"], ["layout-kit-landing", "layout-kit-landing-saas"]],
  [["qr", "ma qr"], []], [["bang mau", "swatch", "color semantic"], []],
  [["logo", "wordmark"], []], [["image overlay", "image focal"], []], [["callout"], []],
  [["touch", "responsive", "breakpoint", "high contrast", "typography", "underline"], []],
  [["ime composition", "composition"], []], [["contact"], []], [["dynamic island"], []],
];
const ALWAYS = [[["badge", "status badge", "badge status pill", "status pill"], ["status-pulse", "autosave-indicator"]]];

const intentIds = (query, table, whole) => {
  const q = layoutWords(query);
  return table.find(([phrases]) => phrases.some((p) => (whole ? q === p : containsWord(q, p))))?.[1];
};
/** The catalog is known not to have this, so another search will not help. */
export const isKnownGap = (query) => intentIds(query, INTENTS)?.length === 0;

function byIds(ids, catalog, kind) {
  const all = KINDS.flatMap((k) => searchable(k, catalog).map((item) => ({ kind: k, item })));
  return (ids ?? []).flatMap((id, i) => all.filter((e) => e.item.id === id && (!kind || kind === e.kind)).map((e) => ({ ...e, score: ids.length - i })));
}

/** A screen search with kind "layout" missed by name: use the layout of the kit that has that screen. */
function layoutsOfKits(query, catalog) {
  return scoreKits(query, catalog.kits ?? []).flatMap(({ item, score }) =>
    (catalog.layouts ?? []).filter((l) => l.id === `layout-kit-${item.id}`).map((l) => ({ kind: "layout", item: l, score })));
}

// Styles kept out of the ranking because they have no full contract yet.
const STORED = [[["editorial", "tap chi"], ["cosmos"]]];
/** Archived specimens and thin styles never rank, but a miss may name the closest one: ui_get still opens it. */
export function storedMatches(query, catalog) {
  const words = layoutWords(query).split(" ").filter((w) => w.length >= 4);
  const styles = (catalog.templates ?? []).filter((t) => intentIds(query, STORED)?.includes(t.id));
  return [...styles, ...(catalog.specimens ?? []).filter((s) => s.tier === "archive" && words.length > 0 &&
    words.every((w) => layoutWords(`${s.id} ${s.name}`).split(" ").some((n) => n === w || (w.length >= 5 && n.startsWith(w)))))];
}

// User's own approvals and change requests per id. Enough to settle near ties, never enough to beat an exact name.
const REVIEW_CAP = 3;
const reviewBoost = (id, weights) => Math.max(-REVIEW_CAP, Math.min(REVIEW_CAP, weights?.get(id) ?? 0));

/** Rank before limiting so moving a peer never duplicates it or evicts #1 in auto mode. */
export function searchAll(query, catalog, { kind, limit = 8, explore, usageCounts, reviewWeights } = {}) {
  const kinds = kind ? [kind] : KINDS;
  let rows = kinds.flatMap(k => scoreKind(k, query, catalog).map(x => ({ kind: k, ...x })));
  if (!rows.length) rows = longQueryMatches(query, catalog, kind);
  if (!rows.length) rows = partialNameMatches(query, catalog, kind);
  const always = byIds(intentIds(query, ALWAYS, true), catalog, kind);
  if (always.length) rows = always;
  if (!rows.length) rows = byIds(intentIds(query, INTENTS), catalog, kind);
  if (!rows.length && kind === "layout" && !isKnownGap(query)) rows = layoutsOfKits(query, catalog);
  if (reviewWeights?.size) rows = rows.map((r) => ({ ...r, score: r.score + reviewBoost(r.item.id, reviewWeights) }));
  rows.sort((a, b) => b.score - a.score);
  if (explore === true) {
    const q = normalize(query);
    const tier = new Map(rows.map(r => [r, exploreTier(r, q, usageCounts)]));
    rows.sort((a, b) => tier.get(a) - tier.get(b));
  } else if (explore === undefined && limit > 1 && rows[0]?.kind === "specimen") {
    const peer = lessUsedPeer(rows[0].item, catalog, usageCounts);
    if (peer && peer.opens < FAMILIAR_OPENS) {
      const index = rows.findIndex(r => r.item === peer.item);
      const row = index < 0 ? { kind: "specimen", item: peer.item, score: 0 } : rows.splice(index, 1)[0];
      rows.splice(1, 0, { ...row, action: peer.action });
    }
  }
  return rows.slice(0, limit).map(({ exactAlias, ...row }) => row);
}

/** The asked kind has nothing: what the other kinds have, so the agent does not read "empty" as "the catalog has none". */
export const otherKinds = (query, catalog, kind) =>
  kind && !isKnownGap(query) ? searchAll(query, catalog, { limit: 3, explore: false }).filter((r) => r.kind !== kind) : [];

/**
 * A kit as ui_kit returns it: its own screens, then the screens of each base kit in `uses`
 * (marked `from`) that the kit does not already have under the same name.
 */
export function kitWithBase(kit, kits) {
  if (!kit.uses?.length) return kit;
  const have = new Set(kit.screens.map((s) => normalize(s.name)));
  const extra = [];
  for (const id of kit.uses) {
    const base = kits.find((k) => k.id === id);
    for (const s of base?.screens ?? []) {
      if (have.has(normalize(s.name))) continue;
      have.add(normalize(s.name));
      extra.push({ ...s, from: id });
    }
  }
  if (!extra.length) return kit;
  const names = extra.map((s) => s.name).join(", ");
  return {
    ...kit,
    screens: [...kit.screens, ...extra],
    brief: `${kit.brief}\n\nMàn nền tảng thêm ở cuối (từ ${kit.uses.join(", ")}): ${names}. Dùng chung gu và thanh điều hướng của app này.`,
  };
}
