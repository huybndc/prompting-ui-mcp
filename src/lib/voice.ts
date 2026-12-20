/** Normalize a Whisper transcript before showing it to the user or forwarding to Forge. */
export function cleanTranscript(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .normalize("NFC")
    .replace(/[\p{Cc}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 4000);
}
