"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { Logo } from "./Logo";
import { CommandPalette } from "./CommandPalette";
import { PalettePicker } from "@/components/theme/PalettePicker";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

const NAV = [
  { href: "/", label: "Forge" },
  { href: "/specimens", label: "Specimens" },
  { href: "/studio", label: "Xưởng UI" },
  { href: "/about", label: "Credits" },
];

export function Header() {
  const pathname = usePathname();
  useEffect(() => {
    if (window.innerWidth < 700) document.querySelector<HTMLElement>('header nav [aria-current="page"]')?.scrollIntoView({inline:"center",block:"nearest"});
  }, [pathname]);
  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-x-2 gap-y-2 px-3.5 py-2.5 sm:h-16 sm:flex-nowrap sm:gap-4 sm:px-8 sm:py-0">
          <Link href="/" aria-label="Prompting — trang chủ" className="shrink-0">
            <Logo />
          </Link>

          <nav className="no-scrollbar order-last flex w-full min-w-0 items-center justify-between gap-0.5 overflow-x-auto rounded-full border border-hairline bg-surface p-[3px] sm:order-none sm:w-auto sm:justify-start sm:shrink">
            {NAV.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors lg:px-3.5 ${
                    active ? "text-canvas" : "inline-flex text-muted hover:text-ink"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      transition={{ type: "spring", stiffness: 500, damping: 38 }}
                      className="absolute inset-0 rounded-full bg-ink"
                    />
                  )}
                  <span className="relative">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Mở bảng lệnh nhanh (Ctrl+K)"
              className="inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-full border border-hairline bg-surface text-[12px] text-muted transition-colors hover:border-hairline-strong hover:text-ink sm:h-auto sm:w-auto sm:px-2.5 sm:py-1.5"
            >
              <Search className="h-3.5 w-3.5" />
              <kbd className="hidden font-mono text-[10.5px] sm:inline">⌘K</kbd>
            </button>
            <div className="hidden sm:block">
              <PalettePicker />
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </>
  );
}
