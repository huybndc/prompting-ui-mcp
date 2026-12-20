/**
 * Pure layout for the `mind-map` specimen: one root, up to 4 branches, leaves per branch.
 * Two modes: "radial" (branches in the 4 corners, leaves inside the branch box) and
 * "ltr" (root on the left, branches in one column, leaves fanning out to the right).
 * Returns absolute boxes in stage pixels plus cubic bezier edges, so the component only animates.
 */

export type MindMapMode = "radial" | "ltr";

export interface MindMapBranch {
  id: string;
  label: string;
  leaves: string[];
  /** Waiting on the user: drawn in the signal colour. */
  hot?: boolean;
}

export interface MindMapBox {
  x: number;
  y: number;
  w: number;
  h: number;
  hidden?: boolean;
}

export interface MindMapEdge {
  id: string;
  d: string;
  hot: boolean;
  hidden: boolean;
}

export interface MindMapLayout {
  root: MindMapBox;
  /** Frame drawn behind a branch (holds the leaves in radial mode). */
  boxes: Record<string, MindMapBox>;
  /** The clickable branch label. */
  branches: Record<string, MindMapBox>;
  /** Keyed `${branchId}:${index}`. */
  leaves: Record<string, MindMapBox>;
  edges: MindMapEdge[];
}

export const MAX_BRANCHES = 4;
export const MIND_MAP_SIZES = { top: 40, bottom: 10, side: 12, rootW: 84, rootH: 28, branchH: 24, leafH: 20, gap: 4, pad: 6 } as const;

const curve = (sx: number, sy: number, ex: number, ey: number) => {
  const mx = (sx + ex) / 2;
  return `M${sx} ${sy} C ${mx} ${sy}, ${mx} ${ey}, ${ex} ${ey}`;
};

export function mindMapLayout(
  mode: MindMapMode,
  width: number,
  height: number,
  input: MindMapBranch[],
  open: ReadonlySet<string>,
): MindMapLayout {
  const { top, bottom, side, rootW, rootH, branchH, leafH, gap, pad } = MIND_MAP_SIZES;
  const list = input.slice(0, MAX_BRANCHES);
  const out: MindMapLayout = { root: { x: 0, y: 0, w: rootW, h: rootH }, boxes: {}, branches: {}, leaves: {}, edges: [] };
  const cy = top + (height - top - bottom) / 2;

  if (mode === "radial") {
    const cx = width / 2;
    out.root = { x: cx - rootW / 2, y: cy - rootH / 2, w: rootW, h: rootH };
    const bw = Math.min(176, Math.round(width * 0.3));
    const colW = (bw - pad * 2 - 2 - gap) / 2;
    list.forEach((b, i) => {
      const right = i % 2 === 1;
      const lower = i >= 2;
      const isOpen = open.has(b.id);
      const rows = Math.ceil(b.leaves.length / 2);
      const bh = pad * 2 + branchH + (isOpen ? rows * (leafH + gap) : 0);
      const x = right ? width - side - bw : side;
      const y = lower ? height - bottom - bh : top;
      out.boxes[b.id] = { x, y, w: bw, h: bh };
      out.branches[b.id] = { x: x + pad, y: y + pad, w: bw - pad * 2, h: branchH };
      b.leaves.forEach((_, j) => {
        const row = Math.floor(j / 2);
        out.leaves[`${b.id}:${j}`] = {
          x: x + pad + 2 + (j % 2) * (colW + gap),
          y: isOpen ? y + pad + branchH + gap + row * (leafH + gap) : y + pad + 2,
          w: colW,
          h: leafH,
          hidden: !isOpen,
        };
        // Radial mode keeps leaves inside the box: their edges exist only to morph from "ltr".
        const anchor = { x: x + bw / 2, y: y + bh / 2 };
        out.edges.push({ id: `${b.id}:${j}`, d: curve(anchor.x, anchor.y, anchor.x, anchor.y), hot: false, hidden: true });
      });
      const sx = right ? cx + rootW / 2 : cx - rootW / 2;
      const sy = cy + (lower ? 6 : -6);
      out.edges.push({ id: b.id, d: curve(sx, sy, right ? x : x + bw, y + bh / 2), hot: !!b.hot, hidden: false });
    });
    return out;
  }

  const slots = list.map((b) => (open.has(b.id) ? Math.max(1, b.leaves.length) : 1));
  const total = slots.reduce((a, n) => a + n, 0) || 1;
  const slotH = Math.min(30, (height - top - bottom) / total);
  let y = top + (height - top - bottom - slotH * total) / 2;
  out.root = { x: side, y: cy - rootH / 2, w: rootW, h: rootH };
  const bx = Math.round(width * 0.34);
  const bw = Math.round(width * 0.22);
  const lx = Math.round(width * 0.66);
  const leafW = 64;
  list.forEach((b, i) => {
    const isOpen = open.has(b.id);
    const bcy = y + (slots[i] * slotH) / 2;
    out.boxes[b.id] = { x: bx - gap, y: bcy - branchH / 2 - gap, w: bw + gap * 2, h: branchH + gap * 2 };
    out.branches[b.id] = { x: bx, y: bcy - branchH / 2, w: bw, h: branchH };
    out.edges.push({ id: b.id, d: curve(side + rootW, cy, bx - gap, bcy), hot: !!b.hot, hidden: false });
    const lsx = bx + bw + gap;
    b.leaves.forEach((_, j) => {
      const ly = isOpen ? y + j * slotH + slotH / 2 : bcy;
      out.leaves[`${b.id}:${j}`] = { x: isOpen ? lx : bx + bw - leafW, y: ly - leafH / 2, w: leafW, h: leafH, hidden: !isOpen };
      out.edges.push({ id: `${b.id}:${j}`, d: curve(lsx, bcy, isOpen ? lx : lsx, ly), hot: !!b.hot && isOpen, hidden: !isOpen });
    });
    y += slots[i] * slotH;
  });
  return out;
}
