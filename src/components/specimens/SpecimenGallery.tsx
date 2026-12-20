"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Maximize2, Plus, Search, SlidersHorizontal, Star, X } from "lucide-react";
import { scopeLabels, layerLabels, CATEGORIES, SPECIMENS, searchSpecimens, type SpecimenCategory, type SpecimenMeta } from "@/data/specimens";
import { Favorite, useFavorites } from "@/components/specimens/Favorite";
import { SpecimenStage } from "@/components/specimens";
import { useOverlay } from "@/components/overlay/OverlayProvider";

const FEELINGS = ["nảy", "công tắc", "trượt dưới", "mờ nền", "lắc lỗi", "sao chép", "đếm số", "kéo thả", "gõ từng chữ", "lướt sáng", "mất nút", "đang tải"];
const BATCH = 24;
const POPULAR_COUNT = SPECIMENS.filter((s) => s.popular).length;
const CATEGORY_ORDER = new Map(CATEGORIES.map((c, i) => [c.id, i]));
const ORIGINAL_ORDER = new Map(SPECIMENS.map((s, i) => [s.id, i]));

type Filter = SpecimenCategory | "all" | "popular" | "favorites";
type Sort = "used" | "new" | "name";
const DEVICE_LABELS = { phone: "Điện thoại", desktop: "Máy tính" } as const;
const SORT_LABELS: Record<Sort, string> = { used: "Hay dùng", new: "Mới", name: "Tên" };

/** "Hay dùng" = ui_get count from the MCP log, then the usual popular-first order. */
function sortList(list: SpecimenMeta[], sort: Sort, usage: Record<string, number>): SpecimenMeta[] {
  if (sort === "name") return [...list].sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "new") return [...list].sort((a, b) => (ORIGINAL_ORDER.get(b.id) ?? 0) - (ORIGINAL_ORDER.get(a.id) ?? 0));
  const base = popularFirst(list);
  const rank = new Map(base.map((s, i) => [s.id, i]));
  return base.sort((a, b) => (usage[b.id] ?? 0) - (usage[a.id] ?? 0) || (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
}

function popularFirst(list: SpecimenMeta[]): SpecimenMeta[] {
  return [...list].sort(
    (a, b) =>
      Number(!!b.popular) - Number(!!a.popular) ||
      (CATEGORY_ORDER.get(a.category) ?? 0) - (CATEGORY_ORDER.get(b.category) ?? 0) ||
      (ORIGINAL_ORDER.get(a.id) ?? 0) - (ORIGINAL_ORDER.get(b.id) ?? 0),
  );
}

/** Mounts the live specimen only once its card nears the viewport, keeping first paint instant. */
function LazyStage({ id }: { id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);
  return (
    <div ref={ref}>
      {visible ? (
        <SpecimenStage id={id} size="card" />
      ) : (
        <div className="h-[230px] rounded-[12px] bg-[#09090B] ring-1 ring-inset ring-white/[0.06]" aria-hidden />
      )}
    </div>
  );
}

const SpecimenCard = memo(function SpecimenCard({
  s,
  used,
  kits,
  uses,
  onOpen,
  onAdd,
}: {
  s: SpecimenMeta;
  used: boolean;
  kits: string[] | undefined;
  uses: number;
  onOpen: (id: string) => void;
  onAdd: (s: SpecimenMeta) => void;
}) {
  const archived = s.tier === "archive";
  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ type: "spring", stiffness: 380, damping: 34 }}
      className="group flex flex-col rounded-[14px] border border-hairline bg-surface p-1.5 transition-colors hover:border-hairline-strong"
    >
      <div className={`relative ${archived ? "opacity-75" : ""}`}>
        <LazyStage id={s.id} />
        <button
          type="button"
          onClick={() => onOpen(s.id)}
          aria-label={`Mở ${s.name}`}
          className="absolute right-2 top-2 z-30 flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-zinc-200 opacity-0 backdrop-blur transition-opacity hover:bg-white/20 focus-visible:opacity-100 group-hover:opacity-100"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
        {s.ab && (
          <span className="pointer-events-none absolute bottom-2 right-2 z-30 rounded-full border border-white/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-zinc-500">
            A/B
          </span>
        )}
      </div>
      <div className="flex items-start justify-between gap-2 px-2.5 pb-1.5 pt-3">
        <button type="button" onClick={() => onOpen(s.id)} className="min-w-0 text-left">
          <h3 className={`flex items-center gap-1.5 text-[14.5px] font-semibold tracking-[-0.015em] transition-colors hover:text-signal ${archived ? "text-ink/75" : ""}`}>
            <span className="truncate">{s.name}</span>
            {archived && <span className="shrink-0 rounded-md bg-hairline px-1.5 py-[1px] text-[10.5px] font-medium text-muted">Kho</span>}
            {s.popular && (
              <span title="Phổ biến" aria-label="Phổ biến" className="inline-flex shrink-0 text-signal">
                <Star className="h-3 w-3 fill-current" />
              </span>
            )}
            {s.badge && (
              <span className={`shrink-0 rounded-full px-1.5 py-[1px] font-mono text-[9px] font-medium uppercase tracking-[0.08em] ${s.badge === "new" ? "bg-signal text-white" : "bg-hairline text-muted"}`}>
                {s.badge === "new" ? "Mới" : "Nâng cấp"}
              </span>
            )}
          </h3>
          <p className="truncate text-[12.5px] text-muted">{s.nameVi}</p>
        </button>
        <Favorite id={s.id} />
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          disabled={used}
          onClick={() => onAdd(s)}
          aria-label={used ? "Đã dùng" : `Dùng ${s.name} vào Prompt`}
          className={`flex h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11.5px] font-medium transition-colors ${
            used ? "border-hairline text-muted" : "border-hairline-strong hover:border-signal hover:text-signal"
          }`}
        >
          {used ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
          Prompt
        </motion.button>
      </div>
      <div className="truncate px-2.5 pb-1 font-mono text-[10.5px] text-muted/90">{scopeLabels[s.scope]} · {layerLabels[s.layer]} · {s.spec}</div>
      <div className="flex min-w-0 gap-1.5 px-2.5 pb-2 text-[12px] text-muted">
        {kits?.length ? (
          <span className="truncate rounded-md border border-hairline px-1.5 py-[1px]" title={kits.join(", ")}>
            Trong kit: {kits.slice(0, 2).join(", ")}{kits.length > 2 ? ` +${kits.length - 2}` : ""}
          </span>
        ) : null}
        <span className="shrink-0 rounded-md border border-hairline px-1.5 py-[1px]">{uses ? `Agent dùng ${uses} lần` : "Chưa dùng"}</span>
      </div>
    </motion.article>
  );
});

export function SpecimenGallery({ usage = {}, kitsOf = {} }: { usage?: Record<string, number>; kitsOf?: Record<string, string[]> }) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<Filter>("all");
  const [device, setDevice] = useState<"" | keyof typeof DEVICE_LABELS>("");
  const [kitOnly, setKitOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("used");
  const [limit, setLimit] = useState(BATCH);
  const [showFilters, setShowFilters] = useState(false);
  const { openSpecimen, addSpecimen, selectedSpecimens, toast } = useOverlay();

  const favorites = useFavorites();
  const [scope, setScope] = useState("");
  const [semantic, setSemantic] = useState<{query: string; ids: string[]; status: string} | null>(null);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), [query]);
  function updateQuery(value: string) {
    pending.current?.abort();
    setSemantic(null);
    setQuery(value);
  }
  async function searchAI() {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setSemantic({query, ids: [], status: "Đang tìm…"});
    try {
      const res = await fetch("/api/specimen-search", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({query}), signal: controller.signal});
      if (!res.ok) throw new Error();
      const {ids} = await res.json() as {ids: string[]};
      if (!controller.signal.aborted) setSemantic({query, ids, status: ids.length ? "" : "AI chưa thấy kết quả phù hợp."});
    } catch {
      if (!controller.signal.aborted) setSemantic({query, ids: [], status: "AI tạm thời gián đoạn. Bạn vẫn có thể tìm cục bộ."});
    }
  }
  const local = useMemo(() => {
    const base =
      cat === "favorites" ? SPECIMENS.filter(s => favorites.includes(s.id)) : cat === "all" ? SPECIMENS : cat === "popular" ? SPECIMENS.filter((s) => s.popular) : SPECIMENS.filter((s) => s.category === cat);
    const filtered = base.filter(s => (!scope || s.scope === scope) && (!device || s.devices.includes(device)) && (!kitOnly || !!kitsOf[s.id]?.length));
    return query.trim() ? searchSpecimens(query, filtered) : sortList(filtered, sort, usage);
  }, [query, cat, favorites, scope, device, kitOnly, sort, usage, kitsOf]);
  const passes = (s: SpecimenMeta) =>
    (!scope || s.scope === scope) && (!device || s.devices.includes(device)) && (!kitOnly || !!kitsOf[s.id]?.length);

  const ai = semantic?.query === query ? semantic : null;
  const extra = (ai?.ids ?? []).flatMap(id => SPECIMENS.filter(s => s.id === id && passes(s) &&
    (cat === "all" || cat === s.category || (cat === "popular" && s.popular) || (cat === "favorites" && favorites.includes(id)))));
  const matched = [...new Set([...extra, ...local])];
  // Core first; archive ("Kho") always at the end, after a divider.
  const list = [...matched.filter((s) => s.tier !== "archive"), ...matched.filter((s) => s.tier === "archive")];
  const coreCount = matched.filter((s) => s.tier !== "archive").length;
  const archiveCount = list.length - coreCount;

  // Batch only the unfiltered "Tất cả" view; searches and category filters render in full.
  const batched = cat === "all" && !query.trim();
  const shown = batched ? list.slice(0, limit) : list;
  const remaining = list.length - shown.length;
  const shownCore = shown.filter((s) => s.tier !== "archive");
  const shownArchive = shown.filter((s) => s.tier === "archive");

  const activeFilters = [
    query.trim() && `“${query.trim()}”`,
    cat === "popular" ? "Phổ biến" : cat === "favorites" ? "Ưa thích" : cat !== "all" && CATEGORIES.find((c) => c.id === cat)?.labelVi,
    scope && scopeLabels[scope as keyof typeof scopeLabels],
    device && DEVICE_LABELS[device],
    kitOnly && "Có trong App Kit",
  ].filter(Boolean) as string[];
  function clearFilters() {
    updateQuery("");
    setCat("all");
    setScope("");
    setDevice("");
    setKitOnly(false);
    setLimit(BATCH);
  }

  const addRef = useRef({ addSpecimen, toast });
  addRef.current = { addSpecimen, toast };
  const onAdd = useMemo(
    () => (s: SpecimenMeta) => {
      addRef.current.addSpecimen(s.id);
      addRef.current.toast(`Đã thêm “${s.name}” vào Prompt`);
    },
    [],
  );

  const quickTabs: { id: Filter; label: string }[] = [
    { id: "all", label: "Tất cả" },
    { id: "popular", label: "Phổ biến" },
    { id: "favorites", label: "Ưa thích" },
  ];
  const activeCategory = CATEGORIES.find((c) => c.id === cat) ?? null;

  return (
    <div className="pb-24 pt-12 sm:pt-16">
      <div className="max-w-[640px]">
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
          Specimens · {SPECIMENS.length} live · {POPULAR_COUNT} phổ biến
        </div>
        <h1 className="mt-3 text-[32px] font-bold leading-[1.08] tracking-[-0.04em] sm:text-[42px]">
          Chạm để cảm nhận.
        </h1>
        <p className="mt-3 text-[14.5px] leading-relaxed text-muted">
          Nhớ hiệu ứng mà quên tên? Cứ tả bằng tiếng Việt, kiểu “nảy” hay “lắc lỗi”.
          <br className="hidden sm:inline" /> Mở mẫu ra để nghe tên tiếng Anh và đưa vào prompt.
        </p>
      </div>

      <div className="mt-8 flex flex-col gap-3">
        <div className="relative flex items-center rounded-full border border-hairline-strong bg-canvas pl-4 pr-2 transition-colors focus-within:border-signal">
          <Search className="h-4 w-4 shrink-0 text-muted" />
          <input
            value={query}
            onChange={(e) => updateQuery(e.target.value)}
            data-ring="wrapper"
            placeholder="nảy, công tắc, lắc lỗi, bottom sheet…"
            aria-label="Tìm specimen"
            className="w-full bg-transparent px-3 py-3 text-[15px] outline-none placeholder:text-muted/80 focus-visible:outline-none"
          />
          {query.trim() && (local.length < 5 || query.trim().split(/\s+/).length >= 5) && (
            <button
              type="button"
              className="mr-1 shrink-0 rounded-full border border-signal px-2.5 py-1 text-[11.5px] font-medium text-signal hover:bg-signal hover:text-white"
              onClick={searchAI}
            >
              Tìm bằng AI
            </button>
          )}
          {query && (
            <button type="button" onClick={() => updateQuery("")} aria-label="Xoá tìm kiếm" className="rounded-full p-1.5 text-muted hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {ai?.status && <span role="status" className="px-1 text-xs text-muted">{ai.status}</span>}

        {/* Single compact toolbar row */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-full border border-hairline p-[2px]">
            {quickTabs.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCat(c.id);
                  setLimit(BATCH);
                }}
                className={`relative whitespace-nowrap rounded-full px-3 py-1 text-[12.5px] font-medium transition-colors ${cat === c.id ? "text-canvas" : "text-muted hover:text-ink"}`}
              >
                {cat === c.id && <motion.span layoutId="cat-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <span className="relative flex items-center gap-1">
                  {c.id === "popular" && <Star className={`h-3 w-3 ${cat === c.id ? "fill-current" : "fill-current text-signal"}`} />}
                  {c.label}
                </span>
              </button>
            ))}
          </div>

          <select
            aria-label="Phạm vi hiệu ứng"
            className="rounded-full border border-hairline-strong bg-canvas px-3 py-1.5 text-[12.5px] text-ink outline-none focus:border-signal"
            value={scope}
            onChange={(e) => {
              setScope(e.target.value);
              setLimit(BATCH);
            }}
          >
            <option value="">Mọi phạm vi</option>
            {Object.entries(scopeLabels).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-expanded={showFilters}
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
              showFilters || activeCategory
                ? "border-ink bg-ink text-canvas"
                : "border-hairline-strong text-muted hover:text-ink"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Danh mục & gợi ý
            <span className="font-mono text-[10.5px] opacity-75">({CATEGORIES.length})</span>
            <motion.span animate={{ rotate: showFilters ? 180 : 0 }} className="inline-flex">
              <ChevronDown className="h-3.5 w-3.5" />
            </motion.span>
          </button>

          {activeCategory && !showFilters && (
            <span className="inline-flex items-center gap-1 rounded-full border border-signal/50 bg-surface px-2.5 py-1 text-[12px] font-medium text-ink">
              {activeCategory.label}
              <span className="text-muted">· {activeCategory.labelVi}</span>
              <button
                type="button"
                aria-label="Bỏ lọc danh mục"
                onClick={() => {
                  setCat("all");
                  setLimit(BATCH);
                }}
                className="ml-0.5 rounded-full p-0.5 text-muted hover:text-signal"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          <select
            aria-label="Thiết bị"
            className={`rounded-full border bg-canvas px-3 py-1.5 text-[12.5px] text-ink outline-none focus:border-signal ${device ? "border-ink font-semibold" : "border-hairline-strong"}`}
            value={device}
            onChange={(e) => {
              setDevice(e.target.value as typeof device);
              setLimit(BATCH);
            }}
          >
            <option value="">Mọi thiết bị</option>
            {Object.entries(DEVICE_LABELS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-pressed={kitOnly}
            onClick={() => {
              setKitOnly((v) => !v);
              setLimit(BATCH);
            }}
            className={`rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
              kitOnly ? "border-ink bg-ink text-canvas" : "border-hairline-strong text-muted hover:border-ink hover:text-ink"
            }`}
          >
            Có trong App Kit
          </button>

          <select
            aria-label="Cách xếp"
            className="rounded-full border border-hairline-strong bg-canvas px-3 py-1.5 text-[12.5px] text-ink outline-none focus:border-signal"
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
          >
            {(Object.keys(SORT_LABELS) as Sort[]).map((id) => (
              <option key={id} value={id}>
                Xếp: {SORT_LABELS[id]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2.5 px-1 text-[12.5px] text-muted" role="status">
          <span>
            {list.length === 0
              ? "0 mẫu khớp."
              : `${coreCount} mẫu lõi${archiveCount ? `, ${archiveCount} mẫu kho ở cuối` : ""}.`}
          </span>
          {activeFilters.length > 0 && list.length > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-full border border-hairline-strong px-2.5 py-0.5 text-[12px] font-medium text-ink transition-colors hover:border-ink"
            >
              Bỏ lọc
            </button>
          )}
        </div>

        {/* Collapsible drawer: 10 categories + 12 feeling chips */}
        <AnimatePresence initial={false}>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
              className="overflow-hidden"
            >
              <div className="flex flex-col gap-3 rounded-[14px] border border-hairline bg-surface p-3.5">
                <div>
                  <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    Danh mục ({CATEGORIES.length})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {CATEGORIES.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setCat(cat === c.id ? "all" : c.id);
                          setLimit(BATCH);
                        }}
                        className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                          cat === c.id
                            ? "border-ink bg-ink text-canvas"
                            : "border-hairline-strong bg-canvas text-muted hover:text-ink"
                        }`}
                      >
                        {c.label}
                        <small className="opacity-75"> · {c.labelVi}</small>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="h-px bg-hairline" />
                <div>
                  <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    Gợi ý theo cảm giác ({FEELINGS.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {FEELINGS.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => updateQuery(query === f ? "" : f)}
                        className={`rounded-full border px-2.5 py-1 text-[12px] transition-colors ${
                          query === f
                            ? "border-signal bg-canvas text-signal"
                            : "border-hairline bg-canvas text-muted hover:border-hairline-strong hover:text-ink"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout" initial={false}>
          {shownCore.map((s) => (
            <SpecimenCard key={s.id} s={s} used={selectedSpecimens.includes(s.id)} kits={kitsOf[s.id]} uses={usage[s.id] ?? 0} onOpen={openSpecimen} onAdd={onAdd} />
          ))}
          {shownArchive.length > 0 && (
            <motion.div key="kho-divider" layout="position" className="col-span-full mt-2 flex items-center gap-3">
              <b className="text-[15px] font-semibold">Kho</b>
              <span className="text-[12.5px] text-muted">{archiveCount} mẫu ít dùng. Agent chỉ thấy khi gọi đúng tên mẫu.</span>
              <hr className="flex-1 border-hairline-strong" />
            </motion.div>
          )}
          {shownArchive.map((s) => (
            <SpecimenCard key={s.id} s={s} used={selectedSpecimens.includes(s.id)} kits={kitsOf[s.id]} uses={usage[s.id] ?? 0} onOpen={openSpecimen} onAdd={onAdd} />
          ))}
        </AnimatePresence>
      </div>

      {batched && remaining > 0 && (
        <div className="mt-8 flex justify-center">
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setLimit((l) => l + BATCH)}
            className="flex items-center gap-1.5 rounded-full border border-hairline-strong px-4 py-2 text-[13px] font-medium transition-colors hover:border-signal hover:text-signal"
          >
            Xem thêm (còn {remaining} hiệu ứng)
            <ChevronDown className="h-3.5 w-3.5" />
          </motion.button>
        </div>
      )}

      {list.length === 0 && (
        <div className="mx-auto mt-16 max-w-[420px] text-center">
          <p className="text-[17px] font-semibold">Không có mẫu nào khớp.</p>
          <p className="mt-1.5 text-[13px] text-muted">
            {cat === "favorites" && activeFilters.length === 1 ? "Nhấn biểu tượng trái tim trên specimen để lưu." : `Đang lọc: ${activeFilters.join(", ")}.`}
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-full bg-ink px-4 py-1.5 text-[13px] font-medium text-canvas transition-opacity hover:opacity-85"
          >
            Bỏ lọc
          </button>
        </div>
      )}
    </div>
  );
}
