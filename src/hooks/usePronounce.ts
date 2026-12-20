"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PronounceResponse } from "@/lib/types";

const clientCache = new Map<string, Promise<PronounceResponse>>();

function fetchPronunciation(word: string): Promise<PronounceResponse> {
  const key = word.toLowerCase();
  let p = clientCache.get(key);
  if (!p) {
    p = fetch(`/api/pronounce?word=${encodeURIComponent(word)}`)
      .then((r) => (r.ok ? (r.json() as Promise<PronounceResponse>) : { word, audioUrl: null, ipa: null }))
      .catch(() => ({ word, audioUrl: null, ipa: null }));
    p.then((r) => {
      if (!r.audioUrl && !r.parts) clientCache.delete(key);
    });
    clientCache.set(key, p);
  }
  return p;
}

const NON_US_HINT = /\b(ja|jp|ko|kr|vi|vn|zh|cn|japanese|korean|vietnamese|chinese|kyoko|otoya|yuna|sora|linh|hoaimy|namminh)\b/i;

function pickUsVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices().filter((v) => {
    const lang = v.lang.replace("_", "-").toLowerCase();
    return lang === "en-us" && !NON_US_HINT.test(v.name) && !NON_US_HINT.test(v.voiceURI);
  });
  const preferred = ["Samantha", "Alex", "Google US English", "Microsoft Aria", "Microsoft Jenny", "Microsoft Guy", "Ava", "Allison"];
  for (const name of preferred) {
    const v = voices.find((x) => x.name.includes(name));
    if (v) return v;
  }
  return voices[0] ?? null;
}

export type PronounceStatus = "idle" | "loading" | "playing" | "error";

export function usePronounce(word: string) {
  const [status, setStatus] = useState<PronounceStatus>("idle");
  const [rate, setRate] = useState<1 | 0.75>(1);
  const [ipa, setIpa] = useState<string | null>(null);
  const [source, setSource] = useState<"mp3" | "tts" | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playId = useRef(0);
  /** Settles (rejects) whatever playback promise is currently pending. */
  const cancelPending = useRef<(() => void) | null>(null);

  // Prefetch metadata (IPA + URL) — never autoplays.
  useEffect(() => {
    let alive = true;
    setIpa(null);
    setSource(null);
    if (word) fetchPronunciation(word).then((r) => alive && setIpa(r.ipa));
    return () => {
      alive = false;
    };
  }, [word]);

  const stop = useCallback(() => {
    playId.current++;
    cancelPending.current?.();
    cancelPending.current = null;
    audioRef.current?.pause();
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setStatus("idle");
  }, []);

  useEffect(() => stop, [stop, word]);

  const playUrl = (url: string, playbackRate: number) =>
    new Promise<void>((resolve, reject) => {
      const a = audioRef.current ?? new Audio();
      audioRef.current = a;
      const done = (fn: () => void) => {
        a.onended = null;
        a.onerror = null;
        cancelPending.current = null;
        fn();
      };
      cancelPending.current = () => done(() => reject(new CancelError()));
      a.src = url;
      a.preload = "auto";
      a.playbackRate = playbackRate;
      (a as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;
      a.onended = () => done(resolve);
      a.onerror = () => done(() => reject(new Error("audio error")));
      a.play().catch((e) => done(() => reject(e)));
    });

  const speak = (text: string, playbackRate: number) =>
    new Promise<void>((resolve, reject) => {
      if (!("speechSynthesis" in window)) return reject(new Error("no tts"));
      const synth = window.speechSynthesis;
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const cleanup = () => {
        settled = true;
        synth.removeEventListener("voiceschanged", go);
        if (timer) clearTimeout(timer);
        cancelPending.current = null;
      };
      function go() {
        if (settled) return;
        synth.removeEventListener("voiceschanged", go);
        if (timer) clearTimeout(timer);
        const voice = pickUsVoice();
        if (!voice) {
          cleanup();
          return reject(new Error("no en-US voice"));
        }
        const u = new SpeechSynthesisUtterance(text);
        u.voice = voice;
        u.lang = "en-US";
        u.rate = playbackRate === 1 ? 0.95 : 0.7;
        u.onend = () => {
          if (settled) return;
          cleanup();
          resolve();
        };
        u.onerror = () => {
          if (settled) return;
          cleanup();
          reject(new Error("tts error"));
        };
        synth.cancel();
        synth.speak(u);
      }
      cancelPending.current = () => {
        if (settled) return;
        cleanup();
        reject(new CancelError());
      };
      if (synth.getVoices().length) go();
      else {
        synth.addEventListener("voiceschanged", go);
        timer = setTimeout(go, 800);
      }
    });

  /** Must be called from an explicit user gesture. */
  const play = useCallback(
    async (playbackRate: 1 | 0.75 = 1) => {
      if (!word) return;
      stop();
      const id = ++playId.current;
      const stale = () => playId.current !== id;
      setRate(playbackRate);
      setStatus("loading");
      const data = await fetchPronunciation(word);
      if (stale()) return;
      if (data.ipa) setIpa(data.ipa);
      setStatus("playing");
      try {
        if (data.parts?.length) {
          for (const part of data.parts) {
            if (stale()) return;
            await playUrl(part.audioUrl, playbackRate);
          }
          setSource("mp3");
        } else if (data.audioUrl) {
          await playUrl(data.audioUrl, playbackRate);
          setSource("mp3");
        } else {
          await speak(word, playbackRate);
          setSource("tts");
        }
        if (!stale()) setStatus("idle");
      } catch (err) {
        if (err instanceof CancelError || stale()) return;
        try {
          await speak(word, playbackRate);
          if (stale()) return;
          setSource("tts");
          setStatus("idle");
        } catch (err2) {
          if (!(err2 instanceof CancelError) && !stale()) setStatus("error");
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [word, stop],
  );

  return { play, stop, status, rate, ipa, source };
}

class CancelError extends Error {}
