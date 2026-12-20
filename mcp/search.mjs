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
  ];
  const aliases = phrases.filter(([phrase]) => containsWord(q, phrase)).map(([, alias]) => alias);
  const tokens = q.split(/[^a-z0-9]+/).filter((t) => t && !SPECIMEN_STOP.has(t));
  return list
    .map((s) => {
      const hay = normalize([s.name, s.nameVi, s.id, s.spec, ...s.keywords].join(" | "));
      const kw = s.keywords.map(normalize);
      let score = 0;
      if (kw.some((k) => k === q)) score += 10;
      if (kw.some((k) => k.includes(q))) score += 5;
      if (normalize(s.name).includes(q)) score += 6;
      if (aliases.some((alias) => hay.includes(alias))) score += 12;
      const words = [...new Set(hay.split(/[^a-z0-9]+/))];
      const hits = tokens.filter((t) => words.some((w) => nearWord(t, w))).length;
      if (hits && hits >= Math.ceil(tokens.length * 0.5)) score += 4 * hits / tokens.length;
      return { item: s, score };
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
  ["nghe nhac", "music"], ["ghi chu", "note"], ["tin nhan", "chat"],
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
      return [{ item, score: names.includes(q) || density ? 2 * ALIAS_BONUS : ALIAS_BONUS }];
    }
    return broad ? [{ item, score: 2 * ALIAS_BONUS }] : [];
  });
}

function scoreKind(kind, query, catalog) {
  // Archive specimens stay reachable through ui_get(id) but never crowd search results.
  if (kind === "specimen") return scoreSpecimens(query, catalog.specimens.filter((s) => s.tier !== "archive"));
  if (kind === "layout") return scoreLayouts(query, catalog.layouts ?? []);
  if (kind === "kit") return scoreKits(query, catalog.kits);
  if (kind === "gu") return scoreText(query, (catalog.templates ?? []).filter((t) => t.taste), guText);
  return scoreText(query, catalog.uiResources, resourceText);
}

/** One ranked list across kinds: [{ kind, item, score }]. Ties keep KINDS order. */
export function searchAll(query, catalog, { kind, limit = 8 } = {}) {
  const kinds = kind ? [kind] : KINDS;
  return kinds
    .flatMap((k, ki) => scoreKind(k, query, catalog).map((x, i) => ({ kind: k, item: x.item, score: x.score, ki, i })))
    .sort((a, b) => b.score - a.score || a.ki - b.ki || a.i - b.i)
    .slice(0, limit)
    .map(({ kind: k, item, score }) => ({ kind: k, item, score }));
}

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
