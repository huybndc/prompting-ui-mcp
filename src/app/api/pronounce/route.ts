import { NextResponse } from "next/server";
import type { PronounceResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CACHE = new Map<string, PronounceResponse>();
const MAX_CACHE = 500;

interface DictPhonetic {
  text?: string;
  audio?: string;
}
interface DictEntry {
  phonetic?: string;
  phonetics?: DictPhonetic[];
}

async function lookup(word: string): Promise<PronounceResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, {
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return { word, audioUrl: null, ipa: null };
    const entries = (await res.json()) as DictEntry[];
    const phonetics = entries.flatMap((e) => e.phonetics ?? []);
    const us = phonetics.find((p) => p.audio && /-us\.mp3$/i.test(p.audio));
    const ipa = us?.text || phonetics.find((p) => p.text)?.text || entries.find((e) => e.phonetic)?.phonetic || null;
    const audioUrl = us?.audio ? (us.audio.startsWith("//") ? `https:${us.audio}` : us.audio) : null;
    return { word, audioUrl, ipa };
  } catch {
    return { word, audioUrl: null, ipa: null };
  } finally {
    clearTimeout(timer);
  }
}

function cleanWord(input: string): string {
  return input
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/[^a-z\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function resolve(word: string): Promise<PronounceResponse> {
  const clean = cleanWord(word);
  if (!clean) return { word, audioUrl: null, ipa: null };

  const whole = await lookup(clean);
  if (whole.audioUrl) return { ...whole, word };

  const words = clean.split(/[\s-]+/).filter((w) => w.length > 0);
  if (words.length > 1) {
    const joined = await lookup(words.join(""));
    if (joined.audioUrl) return { ...joined, word };

    const parts = await Promise.all(words.map((w) => lookup(w)));
    const ipa = parts.every((p) => p.ipa) ? `/${parts.map((p) => p.ipa!.replace(/^\/|\/$/g, "")).join(" ")}/` : whole.ipa;
    const withAudio = parts.filter((p) => p.audioUrl);
    return {
      word,
      audioUrl: withAudio.length === parts.length ? withAudio[0].audioUrl : null,
      ipa,
      parts: withAudio.length === parts.length ? parts.map((p) => ({ word: p.word, audioUrl: p.audioUrl! })) : undefined,
    };
  }
  return { ...whole, word };
}

export async function GET(request: Request) {
  const word = new URL(request.url).searchParams.get("word")?.trim().slice(0, 80) ?? "";
  if (!word) return NextResponse.json({ error: "word is required" }, { status: 400 });

  const key = word.toLowerCase();
  const cached = CACHE.get(key);
  if (cached) return NextResponse.json(cached, { headers: { "Cache-Control": "public, max-age=86400" } });

  const result = await resolve(word);
  if (CACHE.size >= MAX_CACHE) {
    const first = CACHE.keys().next().value;
    if (first !== undefined) CACHE.delete(first);
  }
  if (!result.audioUrl && !result.ipa) {
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  }
  CACHE.set(key, result);
  return NextResponse.json(result, { headers: { "Cache-Control": "public, max-age=86400" } });
}
