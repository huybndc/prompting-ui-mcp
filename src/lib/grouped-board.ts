/**
 * Pure model for the `grouped-board` specimen: one lane per parent group,
 * at most MAX_COLUMNS Kanban-style columns inside it, loose items in a last dashed lane.
 */

export const MAX_COLUMNS = 4;

export type CardStatus = "running" | "done" | "waiting" | "plan";

export interface BoardCard {
  id: string;
  title: string;
  status: CardStatus;
  /** Never opened yet: drawn with a dashed border. */
  unopened?: boolean;
}

export interface BoardColumn {
  id: string;
  title: string;
  cards: BoardCard[];
}

export interface BoardGroup {
  id: string;
  title: string;
  columns: BoardColumn[];
}

export interface LaneSummary {
  id: string;
  /** Total cards, including those in columns cut by the cap. */
  count: number;
  /** Cards waiting on the user. */
  waiting: number;
  columns: (BoardColumn & { waiting: boolean })[];
  /** Columns dropped because of MAX_COLUMNS. */
  hiddenColumns: number;
}

export function summarizeLane(group: BoardGroup): LaneSummary {
  const all = group.columns.flatMap((c) => c.cards);
  const shown = group.columns.slice(0, MAX_COLUMNS);
  return {
    id: group.id,
    count: all.length,
    waiting: all.filter((c) => c.status === "waiting").length,
    columns: shown.map((c) => ({ ...c, waiting: c.cards.some((k) => k.status === "waiting") })),
    hiddenColumns: Math.max(0, group.columns.length - MAX_COLUMNS),
  };
}

/** "N câu chờ bạn", or null when nothing waits. */
export function waitingLabel(n: number): string | null {
  return n > 0 ? `${n} câu chờ bạn` : null;
}
