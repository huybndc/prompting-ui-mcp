"use client";
import { useSyncExternalStore } from "react";
import { Heart } from "lucide-react";

const key = "prompting-favorites";
function snapshot() {
  try { return localStorage.getItem(key) ?? "[]"; } catch { return "[]"; }
}
function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener(key, refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener(key, refresh);
  };
}
function parse(raw: string): string[] {
  try {
    const ids: unknown = JSON.parse(raw);
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : [];
  } catch { return []; }
}
export function useFavorites() {
  return parse(useSyncExternalStore(subscribe, snapshot, () => "[]"));
}
export function Favorite({ id }: { id: string }) {
  const active = useFavorites().includes(id);
  return <button type="button" className="rounded-full p-1.5 hover:text-signal" aria-label="Ưa thích" aria-pressed={active} onClick={() => {
    const ids = parse(snapshot());
    try {
      localStorage.setItem(key, JSON.stringify(ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]));
      window.dispatchEvent(new Event(key));
    } catch { /* Storage unavailable in this browser. */ }
  }}><Heart size={16} className={active ? "fill-current text-signal" : ""} /></button>;
}
