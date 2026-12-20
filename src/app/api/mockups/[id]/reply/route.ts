import { request as httpRequest } from "node:http";
import { z } from "zod";
import { guardMockupRead, guardMockupWrite, logMockupReply, scanUiLab, renameMockupFileApproval } from "@/lib/mockups-store";
import { REPLY_CHOICES, REPLY_REASONS, replyRecipient, replyVariants } from "@/lib/mockup-reply";

export const runtime = "nodejs";
const desk = process.env.DESK_API_URL || "http://127.0.0.1:6856";
const bodySchema = z.object({
  choice: z.enum(REPLY_CHOICES),
  note: z.string().trim(),
  recipientId: z.string(),
  reasons: z.array(z.enum(REPLY_REASONS)).optional(),
});
type Context = { params: Promise<{ id: string }> };
const error = (message: string, status: number) => Response.json({ error: message }, { status });

async function resolveTarget(id: string) {
  const task = (await scanUiLab({ skipDocs: true })).taskMap.get(id);
  if (!task || task.done || task.hidden) return { task: null };
  const res = await fetch(`${desk}/api/sessions/active?detail=1`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error();
  const recipient = replyRecipient(task, (await res.json()).sessions);
  if (recipient) {
    const summary = await fetch(`${desk}/api/mailbox/${encodeURIComponent(recipient.id)}?summary`, {
      cache: "no-store", signal: AbortSignal.timeout(5000),
    });
    if (!summary.ok) throw new Error();
    const info = await summary.json();
    if (info.retired || info.handedOffTo) return { task, recipient: null };
  }
  return { task, recipient };
}

export async function GET(request: Request, { params }: Context) {
  const guard = await guardMockupRead(request);
  if (!guard.ok) return error(guard.error, guard.status);
  if (!guard.authStatus.canWrite) return error("Bạn chỉ có quyền xem.", 403);
  try {
    const { task, recipient } = await resolveTarget((await params).id);
    if (!task) return error("Việc này không còn trong hàng duyệt.", 404);
    return Response.json({ recipient });
  } catch {
    return error("Chưa đọc được phiên Desk.", 503);
  }
}

// Forward the browser's actual Origin and matching Host after guardMockupWrite.
// Node fetch replaces Host with the upstream address, breaking Desk's origin check.
function sendMail(headers: Headers, id: string, text: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const req = httpRequest(new URL(`/api/mailbox/${encodeURIComponent(id)}/send`, desk), {
      method: "POST",
      headers: {
        origin: headers.get("origin")!,
        host: headers.get("x-forwarded-host")?.split(",")[0].trim() || headers.get("host")!,
        "content-type": "application/json",
      },
      signal: AbortSignal.timeout(5000),
    }, res => {
      let data = "";
      res.setEncoding("utf8").on("data", part => { data += part; }).on("error", reject);
      res.on("end", () => {
        if (res.statusCode !== 200) return resolve(false);
        try {
          const saved = JSON.parse(data);
          resolve(saved.ok === true && saved.head === id && saved.message?.text === text);
        } catch (err) { reject(err); }
      });
    });
    req.on("error", reject);
    req.end(JSON.stringify({ text }));
  });
}

export async function POST(request: Request, { params }: Context) {
  const guard = await guardMockupWrite(request);
  if (!guard.ok) return error(guard.error, guard.status);
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return error("Kiểm tra lại lựa chọn và ghi chú.", 400);
  const { choice, note, recipientId } = body.data;
  const reasons = [...new Set(body.data.reasons)];
  const target = await resolveTarget((await params).id).catch(() => null);
  if (!target) return error("Chưa đọc được phiên Desk.", 503);
  const { task, recipient } = target;
  if (!task) return error("Việc này không còn trong hàng duyệt.", 404);
  if (!recipient || recipient.id !== recipientId) return error("Phiên nhận đã thay đổi. Kiểm tra lại trước khi gửi.", 409);

  const text = [
    `Duyệt mockup - ${task.group || task.project} - ${task.name}`,
    choice,
    reasons.length && `Lý do sửa: ${reasons.join(" - ")}`,
    note,
  ].filter(Boolean).join("\n");
  if (text.length > 4000) return error("Tin dài quá 4.000 ký tự. Hãy rút ngắn ghi chú.", 400);
  const selected = replyVariants(task)[REPLY_CHOICES.indexOf(choice)];
  const selection = selected && !selected.approved ? { id: selected.id, name: selected.name } : undefined;
  // Desk delivers under its own session and approves only after saving the message.
  if (request.headers.get("x-desk-delivery") === "prepare") {
    if (reasons.length) await logMockupReply("mockup_reply_prepared", task.id, guard.actor, choice, reasons);
    return Response.json({ recipient, text, selection });
  }

  try {
    if (!await sendMail(request.headers, recipient.id, text)) return error("Desk chưa xác nhận tin nhắn.", 502);
  } catch {
    return error("Mất kết nối. Kiểm tra hộp thư Desk trước khi gửi lại.", 502);
  }

  await logMockupReply("mockup_reply", task.id, guard.actor, choice, reasons);

  // A successful delivery cannot be undone. Never ask the user to resend if only the rename failed.
  if (selection) {
    const result = await renameMockupFileApproval({
      fileId: selection.id, expectedName: selection.name, approve: true, singleVariant: true, actor: guard.actor,
    }).catch(() => null);
    if (!result?.ok) return Response.json({ recipient, warning: "Chưa đánh dấu được bản đã chọn." });
    return Response.json({ recipient, task: result.task });
  }
  return Response.json({ recipient });
}
