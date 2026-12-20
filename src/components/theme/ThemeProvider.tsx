"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Theme = "light" | "dark";
export type Palette = "silver" | "klein" | "concrete" | "mono";

export const PALETTES: { id: Palette; name: string; desc: string; swatch: string; accent: string }[] = [
  { id: "silver", name: "Cool Silver", desc: "Braun · Apple Pro", swatch: "#f4f5f7", accent: "#ff4a00" },
  { id: "klein", name: "Klein Swiss", desc: "Swiss Print · Blue", swatch: "#f7f8fa", accent: "#1d4ed8" },
  { id: "concrete", name: "Concrete Field", desc: "TE Field · Sage", swatch: "#eeeeeb", accent: "#0f766e" },
  { id: "mono", name: "Pure Mono", desc: "#FFF / #000 Sharp", swatch: "#ffffff", accent: "#ff4a00" },
];

interface ThemeCtx {
  theme: Theme;
  palette: Palette;
  setTheme: (t: Theme) => void;
  setPalette: (p: Palette) => void;
  toggle: () => void;
}

const Ctx = createContext<ThemeCtx | null>(null);
const STORAGE_KEY = "prompting-theme";
const PALETTE_KEY = "prompting-palette";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("light");
  const [palette, setPaletteState] = useState<Palette>("silver");

  useEffect(() => {
    setThemeState(document.documentElement.classList.contains("dark") ? "dark" : "light");
    try {
      const saved = localStorage.getItem(PALETTE_KEY) as Palette | null;
      if (saved && PALETTES.some((p) => p.id === saved)) {
        setPaletteState(saved);
        document.documentElement.dataset.palette = saved;
      } else {
        document.documentElement.dataset.palette = "silver";
      }
    } catch {
      document.documentElement.dataset.palette = "silver";
    }
  }, []);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    document.documentElement.classList.toggle("dark", t === "dark");
    try {
      localStorage.setItem(STORAGE_KEY, t);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const setPalette = useCallback((p: Palette) => {
    setPaletteState(p);
    document.documentElement.dataset.palette = p;
    try {
      localStorage.setItem(PALETTE_KEY, p);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const toggle = useCallback(() => {
    setTheme(document.documentElement.classList.contains("dark") ? "light" : "dark");
  }, [setTheme]);

  return (
    <Ctx.Provider value={{ theme, palette, setTheme, setPalette, toggle }}>
      {children}
    </Ctx.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
