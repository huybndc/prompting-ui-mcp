import { describe, expect, it } from "vitest";
import { GU_TASTE } from "@/data/gu-taste";
import { SPECIMENS } from "@/data/specimens";
import { DESIGN_TEMPLATES, buildTemplateBrief } from "@/data/templates";

const RICH = Object.keys(GU_TASTE);
const LABELS = ["Màu:", "Chữ:", "Bố cục và chất liệu:", "Chuyển động:", "Luật cứng:"];

describe("gu giàu (hợp đồng gu, đang thử)", () => {
  it("thử đúng 3 gu, đều là gu có thật", () => {
    expect(RICH.sort()).toEqual(["braun-silver", "notion", "vscode-desk"]);
    for (const id of RICH) expect(DESIGN_TEMPLATES.some((t) => t.id === id)).toBe(true);
  });

  it.each(RICH)("brief của %s kết thúc bằng hợp đồng 5 dòng đúng nhãn và đúng token", (id) => {
    const t = DESIGN_TEMPLATES.find((x) => x.id === id)!;
    const lines = buildTemplateBrief(t).split("\n");
    const at = lines.findIndex((l) => l.startsWith("Hợp đồng gu"));
    expect(at).toBeGreaterThan(0);
    const contract = lines.slice(at + 1);
    expect(contract.map((l) => LABELS.find((p) => l.startsWith(p)))).toEqual(LABELS);
    expect(contract[0]).toContain(t.tokens.accent);
    expect(contract[1]).toContain(t.tokens.font);
    expect(contract[2]).toContain(`${t.tokens.radius}px`);
    // A cockpit gu must not also be told to stay airy.
    expect(lines.some((l) => l.includes("Giữ bố cục thoáng"))).toBe(false);
  });

  it("gu học tập không còn đẩy vàng kem, giấy ấm hay mono cho công thức (chấm mù 15/12)", () => {
    const t = DESIGN_TEMPLATES.find((x) => x.id === "notion")!;
    const brief = buildTemplateBrief(t);
    const guide = brief.split("\n").filter((l) => !l.startsWith("Luật cứng:")).join("\n");
    expect(guide).not.toMatch(/giấy ấm|xám ấm|kem|cream|warm paper|#f7f6f3/i);
    expect(guide).toMatch(/mono chỉ cho nhãn phụ/);
    expect(brief).toMatch(/Luật cứng:.*vàng kem/);
  });

  it("gu thường giữ brief cũ, không có hợp đồng", () => {
    const plain = DESIGN_TEMPLATES.filter((t) => !RICH.includes(t.id));
    expect(plain.length).toBeGreaterThan(0);
    for (const t of plain) {
      const brief = buildTemplateBrief(t);
      expect(brief).not.toContain("Hợp đồng gu");
      expect(brief).toContain("Giữ bố cục thoáng");
    }
  });

  it.each(RICH)("%s: mọi specimen để ghép đều có thật, và không trái luật cứng của gu", (id) => {
    const ids = new Set(SPECIMENS.map((s) => s.id));
    const taste = GU_TASTE[id];
    for (const m of taste.mix) expect(ids.has(m.specimen), m.specimen).toBe(true);
    const t = DESIGN_TEMPLATES.find((x) => x.id === id)!;
    for (const s of t.specimens) expect(ids.has(s), s).toBe(true);
    if (taste.donts.some((d) => /lò xo/.test(d))) {
      expect([...t.specimens, ...taste.mix.map((m) => m.specimen)].filter((s) => /spring/.test(s))).toEqual([]);
    }
  });

  it.each(RICH)("%s có tinh thần, khi không dùng, luật cứng và app làm chứng", (id) => {
    const t = GU_TASTE[id];
    expect(t.status).toBe("trial");
    expect(t.essence.length).toBeGreaterThan(20);
    expect(t.avoidFor.length).toBeGreaterThan(10);
    expect(t.donts.length).toBeGreaterThanOrEqual(3);
    expect(t.evidence.some((e) => /app thật/.test(e.where))).toBe(true);
  });
});
