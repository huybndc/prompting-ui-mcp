"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, ChevronDown, Search } from "lucide-react";
import { DEVICES, type DeviceId, type Screen } from "@/lib/studio";
import {
  matchFlowScreens,
  normalizeKey,
  type AppFlowSpec,
  type BranchTone,
  type FlowPattern,
  type MatchedBranch,
} from "@/lib/studio-flows";

const TONE_DOT: Record<BranchTone, string> = {
  ok: "bg-[#15803d]",
  err: "bg-[#dc2626]",
  warn: "bg-[#b45309]",
  neu: "bg-muted",
};

const TONE_BADGE: Record<BranchTone, string> = {
  ok: "bg-[#15803d]/10 text-[#15803d] dark:text-[#4ade80]",
  err: "bg-[#dc2626]/10 text-[#dc2626] dark:text-[#f87171]",
  warn: "bg-[#b45309]/10 text-[#b45309] dark:text-[#fbbf24]",
  neu: "bg-surface text-muted",
};

export function FlowRail({
  app,
  flows,
  patterns,
  screens,
  device,
  selectedFlowId,
  selectedPattern,
  search,
  onSearch,
  onSelectFlow,
  onSelectPattern,
}: {
  app: string;
  flows: AppFlowSpec[];
  patterns: FlowPattern[];
  screens: Screen[];
  device: DeviceId;
  selectedFlowId: string;
  selectedPattern: string | null;
  search: string;
  onSearch: (q: string) => void;
  onSelectFlow: (flow: AppFlowSpec) => void;
  onSelectPattern: (slug: string) => void;
}) {
  const [flowsOpen, setFlowsOpen] = useState(true);
  const [patternsOpen, setPatternsOpen] = useState(false);

  const q = normalizeKey(search);

  const appFlows = useMemo(() => {
    const mine = flows.filter((f) => normalizeKey(f.app) === normalizeKey(app));
    return mine.filter(
      (f) => !q || normalizeKey(f.name).includes(q) || normalizeKey(f.pattern ?? "").includes(q),
    );
  }, [flows, app, q]);

  const filteredPatterns = useMemo(
    () =>
      patterns.filter(
        (p) =>
          !q ||
          normalizeKey(p.name).includes(q) ||
          normalizeKey(p.slug).includes(q) ||
          p.apps.some((a) => normalizeKey(a).includes(q)),
      ),
    [patterns, q],
  );

  const showFlows = flowsOpen || !!q;
  const showPatterns = patternsOpen || !!q || !!selectedPattern || appFlows.length === 0;

  const countsByFlow = useMemo(() => {
    const map = new Map<string, { captured: number; total: number }>();
    for (const f of appFlows) {
      const m = matchFlowScreens(f, screens, device);
      const captured = m.filter((x) => x.screen || x.fallbackScreen).length;
      map.set(f.id, { captured, total: f.branches.length });
    }
    return map;
  }, [appFlows, screens, device]);

  return (
    <>
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted" />
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Tìm mẫu, luồng…"
          aria-label="Tìm mẫu hoặc luồng"
          className="w-full rounded-full border border-hairline-strong bg-elevated py-1.5 pl-8 pr-3 text-[12.5px] outline-none focus:border-signal"
        />
      </div>

      <button
        type="button"
        onClick={() => setFlowsOpen((v) => !v)}
        aria-expanded={showFlows}
        className="hidden w-full items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted transition-colors hover:text-ink md:flex"
      >
        <span>
          Luồng · {app || "Tất cả"} ({appFlows.length})
        </span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showFlows ? "" : "-rotate-90"}`} />
      </button>

      {showFlows && (
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 md:flex-col md:overflow-visible md:pb-0">
          {appFlows.length === 0 && (
            <p className="text-[12.5px] text-muted">Chưa có luồng cho {app}. Xem thư viện mẫu bên dưới.</p>
          )}
          {appFlows.map((f) => {
            const active = !selectedPattern && f.id === selectedFlowId;
            const cnt = countsByFlow.get(f.id) ?? { captured: 0, total: f.branches.length };
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onSelectFlow(f)}
                className={`flex shrink-0 flex-col gap-0.5 rounded-[11px] border px-2.5 py-2 text-left transition-colors md:w-full ${
                  active
                    ? "border-ink bg-ink text-canvas md:border-hairline-strong md:bg-elevated md:text-ink md:shadow-[0_1px_2px_rgba(17,19,24,0.04)]"
                    : "border-hairline-strong bg-elevated hover:bg-surface md:border-transparent md:bg-transparent"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <b className="truncate text-[13px] font-semibold">{f.name}</b>
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                      active ? "bg-white/20 text-canvas md:bg-ink md:text-canvas" : "bg-surface text-muted"
                    }`}
                  >
                    {cnt.captured}/{cnt.total}
                  </span>
                </span>
                <span className={`font-mono text-[10.5px] ${active ? "text-canvas/80 md:text-muted" : "text-muted"}`}>
                  {f.pattern ? (
                    <>
                      mẫu <strong className={active ? "font-semibold text-signal" : "font-medium"}>{f.pattern}</strong>
                    </>
                  ) : (
                    "dàn ý"
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="my-1 hidden h-px bg-hairline md:block" />
      <button
        type="button"
        onClick={() => setPatternsOpen((v) => !v)}
        aria-expanded={showPatterns}
        className="hidden w-full items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted transition-colors hover:text-ink md:flex"
      >
        <span>Thư viện mẫu · {filteredPatterns.length}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showPatterns ? "" : "-rotate-90"}`} />
      </button>

      {showPatterns && (
        <div className="hidden min-h-0 flex-1 flex-col gap-1 overflow-y-auto md:flex">
          {filteredPatterns.map((p) => {
            const active = selectedPattern === p.slug;
            return (
              <button
                key={p.slug}
                type="button"
                onClick={() => onSelectPattern(p.slug)}
                className={`flex w-full flex-col gap-0.5 rounded-[11px] border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? "border-hairline-strong bg-elevated shadow-[0_1px_2px_rgba(17,19,24,0.04)]"
                    : "border-transparent hover:bg-surface"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <b className="truncate text-[13px] font-semibold">{p.name}</b>
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                      active ? "bg-ink text-canvas" : "bg-surface text-muted"
                    }`}
                  >
                    {p.appCount} app
                  </span>
                </span>
                <span className="font-mono text-[10.5px] text-muted">
                  {p.slug} · {p.branches.length} nhánh
                </span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}

export function FlowStage({
  flow,
  pattern,
  allFlows,
  screens,
  device,
  onOpenScreen,
  onPickAppFlow,
  onCaptureBranch,
}: {
  flow: AppFlowSpec | null;
  pattern: FlowPattern | null;
  allFlows: AppFlowSpec[];
  screens: Screen[];
  device: DeviceId;
  onOpenScreen: (s: Screen) => void;
  onPickAppFlow: (app: string, flowId: string) => void;
  onCaptureBranch: (pageName: string, stateName: string) => void;
}) {
  const [filter, setFilter] = useState("all");
  const [selectedState, setSelectedState] = useState<string | null>(null);

  const matched: MatchedBranch[] = useMemo(
    () => (flow ? matchFlowScreens(flow, screens, device) : []),
    [flow, screens, device],
  );

  // Pattern overview mode when user clicks a pattern in the library that isn't attached to the current app
  if (pattern && !flow) {
    const users = allFlows.filter((f) => f.pattern === pattern.slug);
    return (
      <div className="flex flex-col gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[18px] font-bold tracking-[-0.02em]">{pattern.name}</h1>
            <span className="rounded-full border border-hairline-strong bg-elevated px-2.5 py-0.5 font-mono text-[11px]">
              mẫu <span className="text-signal">{pattern.slug}</span>
            </span>
            <span className="rounded-full bg-surface px-2 py-0.5 font-mono text-[11px] text-muted">
              {pattern.appCount} app dùng
            </span>
          </div>
          {pattern.summary && <p className="mt-1.5 max-w-[640px] text-[13.5px] text-muted">{pattern.summary}</p>}
        </div>

        <div>
          <p className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">
            Nhánh chuẩn ({pattern.branches.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {pattern.branches.map((b, i) => (
              <span
                key={b}
                className="inline-flex items-center gap-1.5 rounded-full border border-hairline-strong bg-elevated px-3 py-1 text-[12px] font-medium"
              >
                <span className="font-mono text-[10.5px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                {b}
              </span>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">
            App đang dùng mẫu này
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {users.length === 0 ? (
              <p className="text-[13px] text-muted">
                Mới có trong danh sách dàn ý ({pattern.apps.join(", ")}). Chưa gắn vào file kịch bản nào.
              </p>
            ) : (
              users.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onPickAppFlow(f.app, f.id)}
                  className="flex items-center justify-between rounded-[14px] border border-hairline-strong bg-elevated p-3.5 text-left transition-colors hover:border-signal"
                >
                  <span>
                    <b className="block text-[14px] font-semibold">
                      {f.app} · {f.name}
                    </b>
                    <span className="font-mono text-[11px] text-muted">
                      {f.file} · {f.branches.length} nhánh
                    </span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-signal" />
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!flow) {
    return (
      <div className="flex h-full min-h-[320px] items-center justify-center text-center text-[13.5px] text-muted">
        Chọn một luồng hoặc mẫu ở cột trái để xem storyboard ảnh chụp thật.
      </div>
    );
  }

  const activeFilter = matched.some((m) => m.branch.state === filter) ? filter : "all";
  const visible = activeFilter === "all" ? matched : matched.filter((m) => m.branch.state === activeFilter);
  const aspectClass =
    device === "desktop" ? "aspect-[16/10] max-w-[260px]" : device === "ipad" ? "aspect-[810/960] max-w-[196px]" : "aspect-[402/615] max-w-[168px]";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[18px] font-bold tracking-[-0.02em]">{flow.name}</h1>
            {flow.pattern && (
              <span className="whitespace-nowrap rounded-full border border-hairline-strong bg-elevated px-2.5 py-0.5 font-mono text-[11px] font-medium">
                mẫu <span className="text-signal">{flow.pattern}</span>
              </span>
            )}
          </div>
          <p className="mt-0.5 font-mono text-[11px] text-muted">
            {flow.app} · {flow.file} · ảnh chụp thật từ .studio/img/
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors ${
            activeFilter === "all"
              ? "border-ink bg-ink text-canvas"
              : "border-hairline-strong bg-elevated text-ink hover:border-ink/40"
          }`}
        >
          Tất cả ({matched.length})
        </button>
        {matched.map(({ branch, screen, fallbackScreen }) => {
          const hasShot = Boolean(screen || fallbackScreen);
          const on = activeFilter === branch.state;
          return (
            <button
              key={branch.num + branch.state}
              type="button"
              onClick={() => setFilter(on ? "all" : branch.state)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                on
                  ? "border-ink bg-ink text-canvas"
                  : hasShot
                    ? "border-hairline-strong bg-elevated text-ink hover:border-ink/40"
                    : "border-dashed border-hairline-strong bg-transparent text-muted hover:text-ink"
              }`}
            >
              <span className={`h-[7px] w-[7px] rounded-full ${TONE_DOT[branch.tone]}`} />
              {branch.state}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="py-8 text-center text-[13px] text-muted">
          {flow.summary || "Luồng này mới ở mức dàn ý — chưa có danh sách nhánh."}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 md:gap-3 xl:grid-cols-3">
          {visible.map(({ branch, screen, fallbackScreen }) => {
            const shot = screen ?? fallbackScreen;
            const picked = selectedState === branch.state;
            const isDialogBranch =
              normalizeKey(flow.name).includes("mã gemini") &&
              !normalizeKey(branch.state).includes("hộp trống") &&
              !normalizeKey(branch.state).includes("đã lưu");

            return (
              <article
                key={branch.num + branch.state}
                onClick={() => setSelectedState(branch.state)}
                onDoubleClick={() => shot && onOpenScreen(shot)}
                className={`flex cursor-pointer flex-col gap-2 rounded-[14px] border p-2 transition-all md:p-2.5 ${
                  picked
                    ? "border-signal bg-elevated ring-1 ring-signal"
                    : shot
                      ? "border-hairline bg-elevated hover:border-hairline-strong"
                      : "border-dashed border-hairline-strong bg-transparent"
                }`}
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="shrink-0 rounded-[6px] bg-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted">
                    {branch.num}
                  </span>
                  <span className="truncate text-[12px] font-semibold md:text-[13px]">{branch.state}</span>
                  <span
                    className={`ml-auto shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 font-mono text-[9.5px] font-medium md:px-2 md:text-[10px] ${
                      TONE_BADGE[branch.tone]
                    }`}
                  >
                    {branch.badge}
                  </span>
                </div>

                <div className="relative flex items-start justify-center rounded-[11px] bg-canvas p-1.5 md:p-2">
                  {shot ? (
                    <div
                      className={`w-full overflow-hidden rounded-[15px] bg-[#0a0b0d] p-[3px] shadow-[0_12px_24px_-16px_rgba(17,19,24,0.45)] md:rounded-[20px] md:p-1 ${aspectClass}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/api/studio/image/${shot.id}`}
                        alt={`${flow.name} — ${branch.state}`}
                        loading="lazy"
                        className={`block h-full w-full rounded-[12px] bg-white object-cover md:rounded-[16px] ${
                          isDialogBranch ? "object-[center_46%]" : "object-top"
                        }`}
                      />
                    </div>
                  ) : (
                    <div
                      className={`flex w-full flex-col items-center justify-center gap-1.5 rounded-[16px] border border-dashed border-hairline-strong bg-surface/60 p-3 text-center ${aspectClass}`}
                    >
                      <span className="text-[12px] font-semibold text-ink">Chưa chụp</span>
                      <span className="text-[11px] leading-snug text-muted">{branch.note || branch.expect}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCaptureBranch(branch.pageName ?? flow.name, branch.state);
                        }}
                        className="mt-1 rounded-full border border-hairline-strong bg-elevated px-2.5 py-1 text-[11px] font-medium text-ink hover:border-signal hover:text-signal"
                      >
                        Chụp nhánh này
                      </button>
                    </div>
                  )}

                  {!screen && fallbackScreen && (
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-ink/85 px-2 py-0.5 font-mono text-[9.5px] text-canvas">
                      ảnh {DEVICES[fallbackScreen.device].label.split(" ")[0]}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1.5 text-[11px] text-muted">
                  <code className="truncate font-mono text-[10.5px] text-ink">{branch.expect}</code>
                  {shot ? (
                    picked ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenScreen(shot);
                        }}
                        className="inline-flex shrink-0 items-center gap-0.5 font-mono text-[10px] font-semibold text-signal hover:underline"
                      >
                        Mở lớn <ArrowUpRight className="h-3 w-3" />
                      </button>
                    ) : (
                      <span className="shrink-0 font-mono text-[10px] text-signal">
                        {shot.by ?? (shot.source === "agent" ? "agent" : "User")}
                      </span>
                    )
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
