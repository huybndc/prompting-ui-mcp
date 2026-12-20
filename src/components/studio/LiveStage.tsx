"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { liveSrc } from "@/lib/studio";

type Resolved =
  | { kind: "ok"; src: string; via: "file" | "saved" | "root"; app: string; root: string | null; launcher: string | null }
  | { kind: "dead"; port: string; app: string; root: string | null; launcher: string | null };

type Phase = "idle" | "opening" | "timeout" | "edit";

const DEAD_POLL_MS = 4000;
const OPEN_POLL_MS = 2000;
const OPEN_LIMIT_MS = 60_000;

function shotTime(iso: string): string {
  const d = new Date(iso);
  const hm = d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", hour12: false });
  return d.toDateString() === new Date().toDateString() ? hm : `${hm} ngày ${d.getDate()}/${d.getMonth() + 1}`;
}

const btn = "inline-flex h-[30px] shrink-0 items-center rounded-full border px-3 text-[13px] transition-colors";
const btnPri = `${btn} border-ink bg-ink text-canvas hover:bg-signal hover:border-signal`;
const btnSec = `${btn} border-hairline-strong bg-elevated text-ink hover:border-ink`;

/**
 * "Chạy thật" stage: asks the server which address answers (file on disk, saved URL, app root).
 * When none does it shows the last screenshot with one line saying why, instead of a blank frame,
 * and keeps checking the port every few seconds while the tab is visible.
 */
export function LiveStage({
  app,
  url,
  screenId,
  shot,
  scale,
  dark,
  onLoopback,
  viewport,
  frame,
  frameWidth,
}: {
  app: string;
  url: string;
  /** Saved screen behind `url`, if any; its stored file path wins over a lookup by name. */
  screenId?: string;
  /** Last screenshot for this page/state/device, shown while the app is down. */
  shot?: { id: string; name: string; createdAt: string };
  scale: number;
  dark: boolean;
  onLoopback: boolean;
  viewport: { width: number; height: number };
  frame: (children: React.ReactNode, scale: number) => React.ReactNode;
  frameWidth: (scale: number) => number;
}) {
  const [res, setRes] = useState<Resolved | null>(null);
  const [bad, setBad] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [rootDraft, setRootDraft] = useState("");
  const [err, setErr] = useState("");
  const openedAt = useRef(0);
  const reqId = useRef(0);

  const resolve = useCallback(async () => {
    const my = ++reqId.current;
    const q = new URLSearchParams({ app, url });
    if (screenId) q.set("id", screenId);
    try {
      const r = await fetch(`/api/studio/live?${q}`, { cache: "no-store" });
      const data = await r.json();
      if (my !== reqId.current) return;
      setRes(r.ok ? (data as Resolved) : null);
      setBad(r.ok ? "" : data.error || "Không kiểm tra được địa chỉ này.");
    } catch {
      if (my === reqId.current) setRes(null);
    }
  }, [app, url, screenId]);

  useEffect(() => {
    setRes(null);
    setBad("");
    setPhase("idle");
    setErr("");
    const t = setTimeout(resolve, 250);
    return () => clearTimeout(t);
  }, [resolve]);

  const dead = res?.kind === "dead";
  useEffect(() => {
    if (!dead || phase === "edit") return;
    const every = phase === "opening" ? OPEN_POLL_MS : DEAD_POLL_MS;
    const timer = setInterval(() => {
      if (phase === "opening" && Date.now() - openedAt.current > OPEN_LIMIT_MS) {
        setPhase("timeout");
        return;
      }
      if (document.visibilityState === "visible") void resolve();
    }, every);
    return () => clearInterval(timer);
  }, [dead, phase, resolve]);

  useEffect(() => {
    if (res?.kind === "ok" && phase === "opening") setPhase("idle");
  }, [res, phase]);

  async function openApp() {
    setErr("");
    openedAt.current = Date.now();
    setPhase("opening");
    try {
      const r = await fetch("/api/studio/live/open", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ app }),
      });
      if (!r.ok) {
        const data = await r.json().catch(() => ({}));
        setErr(data.error || "Không gọi được Launcher.");
        setPhase("idle");
      }
    } catch {
      setErr("Không gọi được Launcher.");
      setPhase("idle");
    }
  }

  async function saveRoot() {
    setErr("");
    try {
      const r = await fetch("/api/studio/live", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ app, root: rootDraft }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(data.error || "Không lưu được địa chỉ.");
        return;
      }
      setPhase("idle");
      void resolve();
    } catch {
      setErr("Không lưu được địa chỉ.");
    }
  }

  const muted = dark ? "text-white/60" : "text-muted";

  if (!res) {
    return (
      <p className={`max-w-[340px] text-center text-[14px] ${muted}`}>
        {bad || (url ? "Đang kiểm tra app…" : "Nhập địa chỉ trang ở thanh trên.")}
      </p>
    );
  }

  if (res.kind === "ok") {
    const live = res.via === "file" ? { src: res.src, remoteOnly: false } : liveSrc(res.src, onLoopback);
    if (!live || live.remoteOnly) {
      return (
        <p className={`max-w-[340px] text-center text-[14px] ${muted}`}>
          App này chỉ chạy được trong trình duyệt trên máy Windows. Trên iPad, bấm Chụp rồi xem ở Ảnh đã lưu.
        </p>
      );
    }
    return frame(
      <iframe
        key={live.src}
        src={live.src}
        title="Xem trước"
        style={{ width: viewport.width, height: viewport.height, transform: `scale(${scale})`, transformOrigin: "0 0" }}
        className="border-0 bg-white"
      />,
      scale,
    );
  }

  const name = res.launcher ?? app;
  const canOpen = !!res.launcher && onLoopback;
  const small = Math.max(0.15, scale * 0.86);
  const noteWidth = Math.max(520, Math.min(780, frameWidth(small)));

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div
        className="flex items-center gap-3 rounded-[12px] border border-hairline-strong bg-elevated py-2.5 pl-3.5 pr-3 text-[13px] text-ink"
        style={{ width: noteWidth }}
        role="status"
      >
        {phase === "edit" ? (
          <form
            className="flex flex-1 items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void saveRoot();
            }}
          >
            <label htmlFor="live-root" className="whitespace-nowrap">
              Địa chỉ của {name}
            </label>
            <input
              id="live-root"
              autoFocus
              value={rootDraft}
              onChange={(e) => setRootDraft(e.target.value)}
              placeholder="http://localhost:5173"
              className="h-[30px] min-w-0 flex-1 rounded-[8px] border border-ink bg-elevated px-2.5 font-mono text-[12px] outline-none"
            />
            <button type="submit" className={btnPri}>
              Lưu và mở
            </button>
            <button
              type="button"
              className={btnSec}
              onClick={() => {
                setErr("");
                setPhase("idle");
              }}
            >
              Huỷ
            </button>
          </form>
        ) : (
          <>
            {phase === "opening" ? (
              <span className="h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-hairline-strong border-t-ink" aria-hidden />
            ) : (
              <i className="h-2 w-2 shrink-0 rounded-full bg-[#9aa0a8]" aria-hidden />
            )}
            <p className="flex-1 leading-[1.45]">
              {phase === "opening" ? (
                <>
                  <b className="font-semibold">Đang mở {name} bằng Launcher.</b>{" "}
                  <span className="text-muted">Khung tự nạp lại khi app chạy, thường mất khoảng 10 giây.</span>
                </>
              ) : phase === "timeout" ? (
                <>
                  <b className="font-semibold">{name} chưa lên sau 60 giây.</b>{" "}
                  <span className="text-muted">Xem cửa sổ Launcher để biết lỗi.</span>
                </>
              ) : (
                <>
                  <b className="font-semibold">
                    {name} chưa chạy ở cổng {res.port}.
                  </b>{" "}
                  <span className="text-muted">
                    {err
                      ? err
                      : canOpen
                        ? shot
                          ? `Đang hiện ảnh chụp lúc ${shotTime(shot.createdAt)}.`
                          : "Chưa có ảnh chụp cho thiết bị này."
                        : res.launcher
                          ? "Mở app từ trình duyệt trên máy Windows, khung sẽ tự nạp lại."
                          : `${name} chưa có trong Launcher nên không mở được từ đây. Hãy mở ${name} rồi khung sẽ tự nạp lại.`}
                  </span>
                </>
              )}
            </p>
            {phase !== "opening" && (
              <>
                {canOpen && (
                  <button type="button" className={btnPri} onClick={openApp}>
                    Mở {name}
                  </button>
                )}
                <button
                  type="button"
                  className={btnSec}
                  onClick={() => {
                    setErr("");
                    setRootDraft(res.root ?? new URL(url).origin);
                    setPhase("edit");
                  }}
                >
                  Đổi địa chỉ app
                </button>
              </>
            )}
          </>
        )}
      </div>
      {phase === "edit" && err && <p className="text-[12.5px] text-signal">{err}</p>}
      {shot ? (
        <div className="relative">
          {frame(
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/studio/image/${shot.id}`} alt={`Ảnh chụp ${shot.name}`} className="block w-full" />,
            small,
          )}
          <span className="absolute bottom-5 left-5 rounded-[6px] bg-[rgba(17,19,24,.82)] px-2 py-1 text-[11.5px] text-[#e7e9ee]">
            Ảnh chụp lúc {shotTime(shot.createdAt)}
          </span>
        </div>
      ) : null}
    </div>
  );
}
