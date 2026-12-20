import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Check, ChevronDown, ChevronUp, Send } from "lucide-react";
import { REPLY_CHOICES, REPLY_REASONS, type Recipient, type ReplyChoice, type ReplyReason } from "@/lib/mockup-reply";
import type { MockupTask } from "@/lib/mockups";

interface Props {
  ref: Ref<(field: "approve" | "open-change") => void>;
  taskId: string;
  locked: boolean;
  onUpdate: (task: MockupTask) => void;
  onBusy: (busy: boolean) => void;
}

export function MockupReply({ ref, taskId, locked, onUpdate, onBusy }: Props) {
  const [choice, setChoice] = useState<ReplyChoice>("Bản 1");
  const [note, setNote] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [reasons, setReasons] = useState<ReplyReason[]>([]);
  const [recipient, setRecipient] = useState<Recipient | null>();
  const [sent, setSent] = useState<{ recipient: Recipient; warning?: string }>();
  const sendingRef = useRef(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const radios = useRef<Array<HTMLButtonElement | null>>([]);
  const url = `/api/mockups/${taskId}/reply`;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      try {
        const response = await fetch(url, { signal, cache: "no-store" });
        const data = await response.json();
        if (!signal.aborted) {
          setRecipient(data.recipient ?? null);
          if (!response.ok) setError(data.error);
        }
      } catch {
        if (!signal.aborted) {
          setRecipient(null);
          setError("Chưa đọc được phiên Desk.");
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [url, reload]);

  function refresh() {
    setError("");
    setRecipient(undefined);
    setReload(n => n + 1);
  }

  function focusField(field: "approve" | "open-change") {
    if (sent) {
      setSent(undefined);
      refresh();
    }
    const focus = () => {
      const control = field === "approve" ? radios.current[REPLY_CHOICES.indexOf(choice)] : textarea.current;
      control?.focus();
    };
    if (sent) requestAnimationFrame(focus);
    else focus();
  }
  useImperativeHandle(ref, () => focusField);

  async function send() {
    if (locked || !recipient || sendingRef.current || sent) return;
    sendingRef.current = true;
    setSending(true);
    onBusy(true);
    setError("");
    try {
      const response = await fetch(url, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ choice, note, recipientId: recipient.id, reasons: reasons.length ? reasons : undefined }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 409) refresh();
        setError(data.error);
        return;
      }
      if (data.task) onUpdate(data.task);
      setSent(data);
    } catch {
      setError("Mất kết nối. Kiểm tra hộp thư Desk trước khi gửi lại.");
    } finally {
      sendingRef.current = false;
      onBusy(false);
      setSending(false);
    }
  }

  if (sent) return (
    <section className="mrev-reply" role="status">
      <h2>Đã gửi - {choice}</h2>
      {note.trim() && <p className="mrev-memo">{note.trim()}</p>}
      <p>Hộp thư Desk - {sent.recipient.title}</p>
      {sent.warning && <p role="alert">{sent.warning}</p>}
      <button type="button" className="mrev-pill" onClick={() => focusField("approve")}>Trả lời lại</button>
    </section>
  );

  return (
    <section className="mrev-reply" aria-label="Trả lời">
      <div>
        <h2>Trả lời</h2>
        <div className="mrev-options" role="radiogroup" aria-label="Chọn một phương án">
          {REPLY_CHOICES.map((option, i) => (
            <button key={option} type="button" role="radio" aria-checked={choice === option}
              ref={el => { radios.current[i] = el; }} tabIndex={choice === option ? 0 : -1}
              disabled={sending} onClick={() => setChoice(option)}
              onKeyDown={event => {
                if (!["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"].includes(event.key)) return;
                event.preventDefault();
                const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
                const next = (i + step + REPLY_CHOICES.length) % REPLY_CHOICES.length;
                setChoice(REPLY_CHOICES[next]);
                radios.current[next]?.focus();
              }}>{option}</button>
          ))}
        </div>
      </div>
      <label>Ghi chú
        <textarea ref={textarea} rows={2} value={note} disabled={sending} placeholder="Bạn muốn chỉnh gì thêm?"
          onChange={event => setNote(event.target.value)} />
      </label>
      <div className="mrev-reasons">
        <button type="button" className="mrev-reasons-toggle" aria-expanded={expanded}
          disabled={sending} onClick={() => setExpanded(open => !open)}>
          Lý do sửa <span>(tùy chọn)</span>
          <span aria-live="polite">{reasons.length > 0 && `${reasons.length} đã chọn`}</span>
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
        {expanded && (
          <div className="mrev-reasons-grid" role="group" aria-label="Lý do sửa">
            {REPLY_REASONS.map(reason => {
              const pressed = reasons.includes(reason);
              return (
                <button key={reason} type="button" aria-pressed={pressed} disabled={sending}
                  onClick={() => setReasons(current => current.includes(reason)
                    ? current.filter(item => item !== reason)
                    : [...current, reason])}>
                  {pressed && <Check size={12} strokeWidth={3} />}
                  {reason}
                </button>
              );
            })}
          </div>
        )}
      </div>
      <div className="mrev-recipient">
        <p>Gửi tới: <span>{recipient === undefined ? "Đang tìm phiên…" : recipient?.title ?? "Chưa xác định được phiên nhận"}</span></p>
        {error && <p role="alert">{error}</p>}
        {(recipient === null || error) && <button type="button" className="mrev-link" onClick={refresh}>Tải lại phiên</button>}
        <button className="mrev-send" type="button" disabled={!recipient || locked || sending}
          aria-busy={sending} onClick={() => void send()}>
          <Send size={16} /> {sending ? "Đang gửi" : "Gửi"}
        </button>
      </div>
    </section>
  );
}
