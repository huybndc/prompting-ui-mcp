"use client";

import type { TermPayload } from "@/components/overlay/FloatingOverlay";
import { InlineRich, type buildTermMatcher } from "./HighlightedText";

/** Minimal markdown for forged prompts: headings, bullets, checklists, paragraphs. */
export function PromptMarkdown({
  markdown,
  matcher,
  onTerm,
}: {
  markdown: string;
  matcher: ReturnType<typeof buildTermMatcher>;
  onTerm: (t: TermPayload) => void;
}) {
  const lines = markdown.split("\n");
  return (
    <div className="flex flex-col gap-1.5 text-[14.5px] leading-[1.7]">
      {lines.map((line, i) => {
        const h = /^(#{1,3})\s+(.*)$/.exec(line);
        if (h) {
          const num = /^(\d+)\.\s+(.*)$/.exec(h[2]);
          return (
            <div key={i} className={`flex items-baseline gap-2.5 ${i === 0 ? "" : "mt-4"}`}>
              {num && <span className="font-mono text-[11px] text-signal">0{num[1]}</span>}
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted">{num ? num[2] : h[2]}</span>
            </div>
          );
        }
        const check = /^\s*- \[[ x]\]\s+(.*)$/.exec(line);
        if (check) {
          return (
            <div key={i} className="flex gap-2.5">
              <span className="mt-[7px] h-3 w-3 shrink-0 rounded-[3px] border border-hairline-strong" />
              <span>
                <InlineRich text={check[1]} matcher={matcher} onTerm={onTerm} />
              </span>
            </div>
          );
        }
        const bullet = /^\s*[-*]\s+(.*)$/.exec(line);
        if (bullet) {
          return (
            <div key={i} className="flex gap-2.5">
              <span className="mt-[11px] h-[3px] w-[7px] shrink-0 bg-ink/40" />
              <span>
                <InlineRich text={bullet[1]} matcher={matcher} onTerm={onTerm} />
              </span>
            </div>
          );
        }
        if (!line.trim()) return <div key={i} className="h-1" />;
        return (
          <p key={i}>
            <InlineRich text={line} matcher={matcher} onTerm={onTerm} />
          </p>
        );
      })}
    </div>
  );
}
