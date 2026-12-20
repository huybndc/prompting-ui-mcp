export interface DeskProject {
  name: string;
  path: string;
}

/** Saved profiles first, then the scanned folders they do not already cover. */
export function deskProjectOptions(saved: DeskProject[], scanned: DeskProject[] | null): DeskProject[] {
  const seen = new Set<string>();
  return [...saved, ...(scanned ?? [])]
    .filter((p) => {
      if (!p.path || seen.has(p.path)) return false;
      seen.add(p.path);
      return true;
    })
    .map(({ name, path }) => ({ name, path }));
}

export function deskProjectLabel(project: DeskProject): string {
  return `${project.name} · ${project.path.replace(/^\/home\/[^/]+/, "~")}`;
}

/** Letters, digits and dashes only, which is what /api/desk/session accepts. Works without a secure context. */
export function newDeskRequestId(now = Date.now(), random = Math.random()): string {
  return `${now.toString(36)}-${random.toString(36).slice(2, 12).padEnd(10, "0")}`;
}
