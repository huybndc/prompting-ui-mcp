"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Compass, FlaskConical, Layers, ListChecks, Play, ShieldCheck, Zap } from "lucide-react";
import type { ForgeAngle, ForgeFormat } from "@/lib/types";

export interface OptionMeta<T extends string> {
  value: T;
  label: string;
  hint: string;
  icon: typeof Layers;
  whenToUse: string;
  sampleLines: string[];
}

export const ANGLE_OPTIONS: OptionMeta<ForgeAngle>[] = [
  {
    value: "direct",
    label: "Làm luôn",
    hint: "Thực thi thẳng, diff tối thiểu",
    icon: Play,
    whenToUse: "Đã rõ việc cần làm, muốn agent sửa code ngay với phạm vi gọn nhất.",
    sampleLines: [
      "## 1. Intent — Implement directly, minimal diff",
      "## 2. UI & Motion Specs — Exact states & transitions",
      "## 3. Scope & Guardrails — List files → edit → diff",
      "## 4. Verification — tsc + build pass, 0 errors",
    ],
  },
  {
    value: "architect",
    label: "Lên plan",
    hint: "Đọc code, đề xuất 2–3 phương án, chưa sửa",
    icon: Compass,
    whenToUse: "Việc còn nhiều hướng hoặc dễ sửa sai — bắt agent đọc code và trình bày phương án trước.",
    sampleLines: [
      "## 1. Intent — Read-only analysis, do NOT edit yet",
      "## 2. Target Behavior — Goals the plan must satisfy",
      "## 3. Guardrails — Propose 2–3 options + trade-offs",
      "## 4. Verification — Files touched, risks, 1 pick",
    ],
  },
  {
    value: "qa",
    label: "Test biên",
    hint: "Edge-case và kiểm thử",
    icon: FlaskConical,
    whenToUse: "Tính năng đã chạy nhưng cần chặn bug ở ca khó và phủ test tự động.",
    sampleLines: [
      "## 1. Intent — Harden edge cases & add tests",
      "## 2. Edge Cases — Empty, long, slow net, error, 2× click",
      "## 3. Guardrails — Write tests first, keep old tests",
      "## 4. Verification — All edge cases & suite green",
    ],
  },
  {
    value: "review",
    label: "Audit",
    hint: "Rà soát UX, bảo mật, nợ kỹ thuật",
    icon: ShieldCheck,
    whenToUse: "Soi code có sẵn về UX, bảo mật, hiệu năng hoặc nợ kỹ thuật trước khi chạm sửa.",
    sampleLines: [
      "## 1. Intent — Audit existing code, report first",
      "## 2. Checklist — UX · A11y · Security · Perf · Debt",
      "## 3. Guardrails — No refactor during audit",
      "## 4. Verification — Severity list + file:line fix",
    ],
  },
];

export const FORMAT_OPTIONS: OptionMeta<ForgeFormat>[] = [
  {
    value: "standard",
    label: "4 lớp",
    hint: "Đầy đủ Intent, Specs, Guardrails, Verification",
    icon: Layers,
    whenToUse: "Tác vụ vừa hoặc phức tạp, cần đầy đủ mục tiêu, spec kỹ thuật và checklist kiểm chứng.",
    sampleLines: [
      "## 1. Intent",
      "## 2. UI & Motion Specs",
      "## 3. Scope & Guardrails",
      "## 4. Verification (- [ ] ...)",
    ],
  },
  {
    value: "short",
    label: "Ngắn",
    hint: "Gọn một đoạn, dán nhanh vào chat",
    icon: Zap,
    whenToUse: "Sửa nhanh, muốn prompt súc tích dán thẳng vào khung chat mà vẫn đủ điều kiện xong.",
    sampleLines: [
      "**Task:** One-paragraph goal",
      "- Key specs & guardrails (≤ 6 bullets)",
      "**Done when:** Check 1 · Check 2",
    ],
  },
  {
    value: "criteria",
    label: "Tiêu chí",
    hint: "Checklist nghiệm thu dạng ticket",
    icon: ListChecks,
    whenToUse: "Làm theo kiểu ticket/issue để agent đối chiếu và tick từng tiêu chí nghiệm thu.",
    sampleLines: [
      "# Task",
      "## Acceptance Criteria",
      "- [ ] Spec & verification checklist",
      "## Constraints",
    ],
  },
];

interface PreviewCardProps {
  item: OptionMeta<string> | null;
  category: string;
}

export function OptionPreviewCard({ item, category }: PreviewCardProps) {
  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key={`${category}-${item.value}`}
          role="tooltip"
          initial={{ opacity: 0, y: 6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 4, scale: 0.98 }}
          transition={{ duration: 0.14, ease: "easeOut" }}
          className="pointer-events-none absolute left-1/2 top-full z-40 mt-2.5 w-[330px] -translate-x-1/2 rounded-[14px] border border-hairline-strong bg-canvas p-3.5 text-left shadow-[0_14px_34px_-10px_rgba(0,0,0,0.22)]"
        >
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
              <item.icon className="h-3.5 w-3.5 text-signal" />
              {item.label}
            </span>
            <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted">{category}</span>
          </div>
          <p className="mb-2.5 text-[12px] leading-[1.45] text-muted">
            <span className="font-medium text-ink">Khi nào dùng:</span> {item.whenToUse}
          </p>
          <div className="rounded-[10px] border border-hairline bg-surface px-2.5 py-2">
            <div className="mb-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted">Khung output mẫu</div>
            <pre className="whitespace-pre-wrap font-mono text-[10.5px] leading-[1.5] text-ink/90">
              {item.sampleLines.join("\n")}
            </pre>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
