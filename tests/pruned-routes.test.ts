import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "vitest";

const src = resolve(__dirname, "../src");

test("retired routes stay out of the app and its navigation", () => {
  const retired = ["about", "specimens", "voice", "api/voice", "api/pronounce"];
  for (const route of retired) {
    expect(existsSync(resolve(src, "app", route)), route).toBe(false);
  }

  const url = new RegExp('["\'`]/(?:' + retired.join("|") + ')(?=[/?#"\'`])');
  const stale = readdirSync(src, { recursive: true, encoding: "utf8" })
    .filter(file => /\.tsx?$/.test(file) && !file.endsWith(".test.ts"))
    .filter(file => {
      const code = readFileSync(resolve(src, file), "utf8");
      return url.test(code) || /\b(usePronounce|AudioControls)\b/.test(code);
    });
  expect(stale).toEqual([]);
});
