"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

const spring = { type: "spring" as const, stiffness: 520, damping: 32, mass: 0.8 };

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"}
      onClick={toggle}
      className="group relative flex h-8 w-[60px] shrink-0 items-center rounded-full border border-hairline-strong bg-surface p-[3px] transition-colors hover:border-ink/30"
    >
      <Sun
        aria-hidden
        className={`absolute left-[9px] h-3 w-3 transition-opacity duration-200 ${isDark ? "opacity-40" : "opacity-0"}`}
        strokeWidth={2}
      />
      <Moon
        aria-hidden
        className={`absolute right-[9px] h-3 w-3 transition-opacity duration-200 ${isDark ? "opacity-0" : "opacity-40"}`}
        strokeWidth={2}
      />
      <motion.span
        initial={false}
        animate={{ x: isDark ? 28 : 0 }}
        transition={spring}
        whileTap={{ scale: 0.86 }}
        className="relative z-10 flex h-[24px] w-[24px] items-center justify-center rounded-full bg-ink text-canvas shadow-[0_1px_2px_rgba(0,0,0,0.25),0_2px_6px_rgba(0,0,0,0.12)]"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={isDark ? "moon" : "sun"}
            initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
            transition={{ type: "spring", stiffness: 600, damping: 28 }}
            className="flex"
          >
            {isDark ? <Moon className="h-3 w-3" strokeWidth={2.4} /> : <Sun className="h-3 w-3" strokeWidth={2.4} />}
          </motion.span>
        </AnimatePresence>
      </motion.span>
    </button>
  );
}
