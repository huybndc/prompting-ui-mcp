import { normalizeVi, parseMockupFilename, type MockupTask } from "./mockups";

export const REPLY_CHOICES = ["Bản 1", "Bản 2", "Giữ nguyên"] as const;
export const REPLY_REASONS = ["Chật/bày nhiều", "Lệch phong cách app", "Thiếu điều khiển", "Màu/gu"] as const;
export type ReplyReason = typeof REPLY_REASONS[number];
export type ReplyChoice = typeof REPLY_CHOICES[number];
export type Recipient = { id: string; title: string };

export function replyVariants(task: Pick<MockupTask, "files" | "hiddenFiles">) {
  const files = [...task.files, ...(task.hiddenFiles ?? [])];
  const candidates = files.map(file => {
    const { number, baseName, code } = parseMockupFilename(file.name);
    const label = normalizeVi(baseName.slice(code.length).replace(/\.[^.]+$/, ""))
      .replace(/[ _.-]+/g, " ").trim();
    return { file, number, label };
  }).filter(({ number }) => number === 3 || number === 4);

  // S5 keeps the numbered filenames. Only accept the old revision labels in their own slots.
  const variants = ["ban da chon", "ban sua"].map((alias, index) => {
    const slot = candidates.filter(c => c.number === index + 3);
    const numbered = new RegExp(`^ban ?${index + 1}\\b`);
    const standard = slot.filter(c => numbered.test(c.label));
    const matches = standard.length ? standard : slot.filter(c => c.label === alias);
    return matches.length === 1 ? matches[0].file : undefined;
  });
  // The rename step can only unmark a previous choice returned in this pair.
  if (candidates.some(({ file }) => file.approved && !variants.includes(file))) {
    return [undefined, undefined];
  }
  return variants;
}

export function isComparison(name: string, size?: [number, number]) {
  if (/\bso[ _-]+sanh\b/.test(normalizeVi(name))) return true;
  // Only the first file is the comparison sheet. Individual phone crops can also be wide.
  const { device, number } = parseMockupFilename(name);
  return device === "phone" && number === 1 && Boolean(size && size[0] > size[1]);
}

type Session = Recipient & {
  role?: string;
  live: boolean;
  level?: number;
  archived?: boolean;
  handedOffTo?: string;
  prompt?: string;
  openedBy?: { sessionId?: string; name?: string };
};

// UI Lab has no creator ID. Prefer the signature of a session naming this
// particular folder. Never choose between unrelated heads by array order.
export function replyRecipient(task: Pick<MockupTask, "name" | "group" | "project">, sessions: Session[]): Recipient | null {
  const active = sessions.filter(s => s.live && !s.archived && !s.handedOffTo && s.role !== "review");
  const external = new Map<string, Recipient>();
  const heads = new Map<string, Recipient>();
  const owners = new Map<string, Recipient>();
  const folder = normalizeVi(task.name);
  const project = normalizeVi(task.group || task.project);
  const subject = folder.replace(/\s*\(\d+-\d+\)$/, "");
  for (const s of active) {
    const head = s.role === "head" || s.level === 1;
    const parentId = s.openedBy?.sessionId;
    let target: Recipient | undefined;
    if (head) {
      target = s;
    } else if (parentId) {
      target = active.find(p => p.id === parentId);
      // An external conductor has no session row, only the signed level-2 children.
      if (!target && s.level === 2 && s.openedBy?.name && !sessions.some(p => p.id === parentId)) {
        target = { id: parentId, title: s.openedBy.name };
      }
    }
    if (!target) continue;
    const recipient = { id: target.id, title: (target.title || "Đầu não đang mở").replaceAll("\u00b7", "-") };
    if (s.role === "head") heads.set(target.id, recipient);
    else if (s.level === 2 && !sessions.some(p => p.id === target.id)) external.set(target.id, recipient);
    const text = normalizeVi([s.title, s.prompt].join(" "));
    if (text.includes(folder) || (project && text.includes(project) && subject && normalizeVi(s.title || "").includes(subject))) {
      owners.set(target.id, recipient);
    }
  }
  const candidates = owners.size ? owners : heads.size ? heads : external;
  return candidates.size === 1 ? [...candidates.values()][0] : null;
}
