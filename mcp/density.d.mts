import type { Page } from "playwright-core";
export interface Density {
  width: number;
  height: number;
  blocks: number;
  beforePct: number | null;
  controls: number;
  fontSizes: number;
  accents: number;
  issues: ("input-outside" | "input-covered" | "button-outside" | "button-covered")[];
}
export function measureDensity(page: Page): Promise<Density | null>;
export function densityReport(current: Density | null, baseline?: Density | null): { measured: boolean; text: string; warnings: string[] };
