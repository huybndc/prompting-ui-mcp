import { normalizeVi } from "./mockups";

export function indexDoc(content: string, normalize = normalizeVi) {
  // A sentinel preserves leading blank lines while normalizeVi trims the string.
  const full = normalize("!" + content).slice(1);
  return { full, head: full.split(/\r?\n/, 18).join("\n") };
}

export function matchesDoc(doc: ReturnType<typeof indexDoc>, folder: string) {
  const name = normalizeVi(folder);
  const base = name.replace(/\s*\(\d{1,2}-\d{1,2}\)\s*$/, "");
  return Boolean(
    base &&
    (doc.full.includes(name) || (base.length >= 6 && doc.head.includes(base))),
  );
}
