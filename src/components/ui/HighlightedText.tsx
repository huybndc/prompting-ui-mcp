"use client";

import { Fragment, useMemo } from "react";
import type { TermPayload } from "@/components/overlay/FloatingOverlay";

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function buildTermMatcher(terms: TermPayload[]) {
  const map = new Map<string, TermPayload>();
  for (const t of terms) {
    const k = t.term.trim().toLowerCase();
    if (k.length >= 2 && !map.has(k)) map.set(k, t);
  }
  const keys = [...map.keys()].sort((a, b) => b.length - a.length);
  if (!keys.length) return null;
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${keys.map(escapeRegex).join("|")})(?![\\p{L}\\p{N}])`, "giu");
  return { re, map };
}

export function HighlightedText({
  text,
  matcher,
  onTerm,
}: {
  text: string;
  matcher: ReturnType<typeof buildTermMatcher>;
  onTerm: (t: TermPayload) => void;
}) {
  const parts = useMemo(() => {
    if (!matcher) return [text];
    const out: (string | { surface: string; term: TermPayload })[] = [];
    let last = 0;
    matcher.re.lastIndex = 0;
    for (const m of text.matchAll(matcher.re)) {
      const idx = m.index ?? 0;
      if (idx > last) out.push(text.slice(last, idx));
      const term = matcher.map.get(m[0].toLowerCase());
      out.push(term ? { surface: m[0], term } : m[0]);
      last = idx + m[0].length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
  }, [text, matcher]);

  return (
    <>
      {parts.map((p, i) =>
        typeof p === "string" ? (
          <Fragment key={i}>{p}</Fragment>
        ) : (
          <button
            key={i}
            type="button"
            onClick={() => onTerm(p.term)}
            className="term-underline inline cursor-pointer appearance-none bg-transparent p-0 text-inherit [font:inherit]"
          >
            {p.surface}
          </button>
        ),
      )}
    </>
  );
}

/** Inline renderer: **bold**, `code`, and clickable terms. */
export function InlineRich({
  text,
  matcher,
  onTerm,
}: {
  text: string;
  matcher: ReturnType<typeof buildTermMatcher>;
  onTerm: (t: TermPayload) => void;
}) {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {tokens.map((tok, i) => {
        if (tok.startsWith("`") && tok.endsWith("`")) {
          return (
            <code key={i} className="rounded-[5px] border border-hairline bg-surface px-1 py-px font-mono text-[0.86em]">
              <HighlightedText text={tok.slice(1, -1)} matcher={matcher} onTerm={onTerm} />
            </code>
          );
        }
        if (tok.startsWith("**") && tok.endsWith("**")) {
          return (
            <strong key={i} className="font-semibold">
              <HighlightedText text={tok.slice(2, -2)} matcher={matcher} onTerm={onTerm} />
            </strong>
          );
        }
        return <HighlightedText key={i} text={tok} matcher={matcher} onTerm={onTerm} />;
      })}
    </>
  );
}
