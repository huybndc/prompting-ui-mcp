"use client";

import { useCallback, useEffect, useState } from "react";
import { Check } from "lucide-react";
import type { CleanupItem } from "@/lib/mockup-cleanup";

const THRESHOLDS = [7, 15, 21, 30];
const PROJECT_COLORS: Record<string, string> = {
  Desk: "#33415c",
  Assistant: "#7a4a12",
  Notes: "#1f5f55",
  Examples: "#5b3a6e",
  Prompting: "#8a2f2f",
};

const mb = (bytes: number) => `${(bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0)} MB`;

export function MockupCleanup({ canWrite, onClose, onChanged }: { canWrite: boolean; onClose: () => void; onChanged: () => void }) {
  const [items, setItems] = useState<CleanupItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState(15);
  const [project, setProject] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ files: number; bytes: number } | null>(null);

  const load = useCallback(async () => {
    setItems(null);
    setError(null);
    try {
      const res = await fetch("/api/mockups/cleanup", { cache: "no-store" });
      const data = (await res.json()) as { items?: CleanupItem[]; error?: string };
      if (!res.ok || !data.items) throw new Error(data.error || `HTTP ${res.status}`);
      setItems(data.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Mất kết nối.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const aged = (items ?? []).filter((i) => i.idle >= days);
  const shown = aged.filter((i) => !project || i.project === project);
  const chosen = aged.filter((i) => picked.has(i.id));
  const total = chosen.reduce((a, i) => ({ files: a.files + i.files, bytes: a.bytes + i.bytes }), { files: 0, bytes: 0 });
  const byProject = [...new Set(aged.map((i) => i.project))].map((name) => ({
    name,
    bytes: aged.filter((i) => i.project === name).reduce((a, i) => a + i.bytes, 0),
  }));
  const neverChosen = chosen.filter((i) => !i.chosen).length;
  const rule = `Mỗi việc được tick bị bỏ cả thư mục, gồm bản đã chọn và ảnh App thật.${neverChosen ? ` Có ${neverChosen} việc chưa từng chọn bản nào.` : ""}`;

  const change = (fn: () => void) => {
    fn();
    setSure(false);
    setDone(null);
  };

  const toggle = (id: string) =>
    change(() =>
      setPicked((p) => {
        const next = new Set(p);
        if (!next.delete(id)) next.add(id);
        return next;
      }),
    );

  const pickAllChosen = () =>
    change(() => {
      const ids = shown.filter((i) => i.chosen).map((i) => i.id);
      const every = ids.every((id) => picked.has(id));
      setPicked((p) => {
        const next = new Set(p);
        ids.forEach((id) => (every ? next.delete(id) : next.add(id)));
        return next;
      });
    });

  const discard = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/mockups/cleanup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ids: chosen.map((i) => i.id) }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
      setDone(total);
      setPicked(new Set());
      onChanged();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Mất kết nối.");
    } finally {
      setBusy(false);
      setSure(false);
    }
  };

  return (
    <section className="mrev-clean" aria-label="Dọn việc đã xong">
      <div className="mrev-clean-hero">
        <div className="mrev-clean-line">
          <span className="mrev-clean-big">{items ? mb(aged.reduce((a, i) => a + i.bytes, 0)) : "…"}</span>
          <span className="mrev-sub">
            {items ? `${aged.length} việc đã xong không đổi từ ${days} ngày` : "Đang quét UI Lab"}
            <br />
            Quá 30 ngày, việc chưa từng chọn bản nào tự vào Thùng rác.
          </span>
          <button type="button" className="mrev-pill" onClick={onClose}>
            Về Đã xong
          </button>
        </div>
        {byProject.length > 0 && (
          <div className="mrev-clean-stack">
            {byProject.map((p) => (
              <button
                key={p.name}
                type="button"
                aria-pressed={project === p.name}
                className={project && project !== p.name ? "dim" : ""}
                style={{ flex: p.bytes, background: PROJECT_COLORS[p.name] ?? "#444b57" }}
                onClick={() => change(() => setProject(project === p.name ? null : p.name))}
              >
                {p.name} {mb(p.bytes)}
              </button>
            ))}
          </div>
        )}
        <div className="mrev-clean-tools">
          <span className="mrev-sub">Không đổi từ</span>
          <div className="mrev-seg" role="group" aria-label="Mốc tuổi">
            {THRESHOLDS.map((d) => (
              <button
                key={d}
                type="button"
                className={days === d ? "on" : ""}
                aria-pressed={days === d}
                onClick={() => change(() => {
                  setDays(d);
                  setProject(null);
                  setPicked(new Set());
                })}
              >
                {d} ngày
              </button>
            ))}
          </div>
          <button type="button" className="mrev-pill ml-auto" disabled={!shown.some((i) => i.chosen)} onClick={pickAllChosen}>
            Chọn mọi việc đã có bản chọn
          </button>
        </div>
      </div>

      <div className="mrev-clean-body">
        {error ? (
          <div className="mrev-empty" role="alert">
            <h3>{items ? "Không dọn được" : "Không đọc được UI Lab"}</h3>
            <p>{error}</p>
            <button type="button" className="mrev-pill primary" onClick={() => void load()}>
              Quét lại
            </button>
          </div>
        ) : !items ? (
          <div className="mrev-clean-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="mrev-sk" style={{ height: 130, borderRadius: 14 }} />
            ))}
          </div>
        ) : aged.length === 0 ? (
          <div className="mrev-empty">
            <h3>Không có việc nào cũ từ {days} ngày</h3>
            <p>Chọn mốc ngắn hơn để xem thêm.</p>
            <button type="button" className="mrev-pill" onClick={() => change(() => setDays(7))}>
              Xem mốc 7 ngày
            </button>
          </div>
        ) : (
          <div className="mrev-clean-grid">
            {shown.map((i) => {
              const on = picked.has(i.id);
              return (
                <article key={i.id} className={`mrev-clean-card ${on ? "on" : ""}`}>
                  <button type="button" role="checkbox" aria-checked={on} onClick={() => toggle(i.id)}>
                    <span className="mrev-clean-tick">{on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}</span>
                    <span className="mrev-clean-tx">
                      <b>{i.name}</b>
                      <span className="mrev-sub">
                        {i.project} - không đổi {i.idle} ngày - {i.files} file
                      </span>
                      <span className={`mrev-clean-note ${i.dropIn === null ? "" : "warn"}`}>
                        {i.dropIn !== null
                          ? `Chưa từng chọn bản nào, ${i.dropIn > 0 ? `còn ${i.dropIn} ngày sẽ tự bỏ` : "sắp tự bỏ"}`
                          : i.chosen
                            ? "Có bản đã chọn, chỉ ẩn chứ không tự bỏ"
                            : "Có ảnh App thật, không tự bỏ"}
                      </span>
                    </span>
                    <b>{mb(i.bytes)}</b>
                  </button>
                  <div className="mrev-clean-shots">
                    {i.thumbs.length ? (
                      i.thumbs.map((id) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={id} src={`/api/mockups/files/${id}`} alt="" loading="lazy" decoding="async" />
                      ))
                    ) : (
                      <span className="mrev-sub">Chỉ có file HTML hoặc GIF</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <div className="mrev-clean-foot">
        {done ? (
          <>
            <div role="status">
              <b>
                Đã đưa {done.files} file ({mb(done.bytes)}) vào Thùng rác Windows.
              </b>
              <span className="mrev-sub">Muốn lấy lại: mở Thùng rác, chọn thư mục, bấm Restore.</span>
            </div>
            <button type="button" className="mrev-pill" onClick={() => setDone(null)}>
              Đóng
            </button>
          </>
        ) : sure ? (
          <>
            <div>
              <b>
                Đưa {total.files} file của {chosen.length} việc vào Thùng rác?
              </b>
              <span className="mrev-sub">{rule}</span>
            </div>
            <button type="button" className="mrev-pill" disabled={busy} onClick={() => setSure(false)}>
              Huỷ
            </button>
            <button type="button" className="mrev-pill danger" disabled={busy} onClick={() => void discard()}>
              {busy ? "Đang chuyển…" : "Chuyển vào Thùng rác"}
            </button>
          </>
        ) : (
          <>
            <div>
              <b>{chosen.length ? `${chosen.length} việc, ${total.files} file, ${mb(total.bytes)}` : "Chưa chọn gì"}</b>
              <span className="mrev-sub">{canWrite ? rule : "Thiết bị này chỉ được xem."}</span>
            </div>
            <button type="button" className="mrev-pill primary" disabled={!chosen.length || !canWrite} onClick={() => setSure(true)}>
              {chosen.length ? `Dọn ${mb(total.bytes)}` : "Dọn"}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
