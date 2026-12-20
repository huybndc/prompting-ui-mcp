const ACCEPTED = new Set(["vietnamese", "english", "korean"]);
const JAPANESE_SCRIPT = /[\u3040-\u30ff\u4e00-\u9fff]/;

/** Whisper sometimes labels Korean speech as Japanese; retry once with language=ko when the result is outside vi/en/ko and looks Japanese. */
export function shouldRetryAsKorean(language: string | undefined, text: string): boolean {
  if (ACCEPTED.has((language ?? "").toLowerCase())) return false;
  return JAPANESE_SCRIPT.test(text);
}
