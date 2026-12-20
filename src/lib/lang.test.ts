import { describe, expect, it } from "vitest";
import { shouldRetryAsKorean } from "./lang";

describe("shouldRetryAsKorean", () => {
  it.each(["vietnamese", "english", "korean", "Korean"])("keeps %s", (l) => {
    expect(shouldRetryAsKorean(l, "こんにちは")).toBe(false);
  });
  it("retries Japanese with kana", () => expect(shouldRetryAsKorean("japanese", "こんにちは")).toBe(true));
  it("retries when kanji only", () => expect(shouldRetryAsKorean("chinese", "今日は")).toBe(true));
  it("keeps other languages without Japanese script", () => expect(shouldRetryAsKorean("french", "bonjour")).toBe(false));
  it("retries when language is missing but text is Japanese", () => expect(shouldRetryAsKorean(undefined, "テスト")).toBe(true));
  it("does not retry missing language with plain text", () => expect(shouldRetryAsKorean(undefined, "hello")).toBe(false));
});
