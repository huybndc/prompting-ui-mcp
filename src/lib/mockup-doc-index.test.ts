import { expect, it, vi } from "vitest";
import { indexDoc, matchesDoc } from "./mockup-doc-index";
import { normalizeVi } from "./mockups";

it("normalizes each note once across task matches and respects the 18-line header", () => {
  const normalize = vi.fn(normalizeVi);
  const doc = indexDoc(
    "Đầu trang\n".repeat(18) + "Trích dẫn (6-12)",
    normalize,
  );
  expect(matchesDoc(doc, "Trích dẫn (6-12)")).toBe(true);
  expect(matchesDoc(doc, "Trích dẫn (7-12)")).toBe(false);
  expect(matchesDoc(doc, "Đầu trang (7-12)")).toBe(true);
  expect(normalize).toHaveBeenCalledTimes(1);
});
