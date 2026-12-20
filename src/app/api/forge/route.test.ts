import { afterEach, describe, expect, it, vi } from "vitest";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { POST } from "./route";
import { POST as translatePOST } from "./translate/route";
import { selectPromptSpecimens } from "@/lib/forge-service";
import { SPECIMENS } from "@/data/specimens";

// Dummy keys only: fetch is stubbed, nothing leaves the process.

const groq = (data: unknown) => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(data) } }] }), { status: 200 });
const forge = (extra: Record<string, unknown> = {}) =>
  POST(new Request("http://localhost/api/forge", { method: "POST", body: JSON.stringify({ rawInput: "Sửa nút lưu bị mất", ...extra }) }));

describe("POST /api/forge single-pass & translation", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("makes a single Groq call by default (lazy VI translation)", async () => {
    vi.stubEnv("GROQ_API_KEY", "primary");
    vi.stubEnv("GROQ_API_KEY_BACKUP", "");
    const f = vi.fn().mockResolvedValueOnce(groq({ intent: "Keep the save button visible.", motionSpecs: "- position: sticky" }));
    vi.stubGlobal("fetch", f);

    const body = await (await forge()).json();

    expect(f).toHaveBeenCalledTimes(1);
    expect(body.provider).toBe("groq");
    expect(body.markdown).toContain("Keep the save button visible.");
    expect(body.markdownVi).toBe("");
  });

  it("cuts a wordy Groq answer to the compact shape", async () => {
    vi.stubEnv("GROQ_API_KEY", "primary");
    vi.stubEnv("GROQ_API_KEY_BACKUP", "");
    const verification = ["- [ ] Save stays visible with 50 items.", "- [ ] `npm run build` passes.", "- [ ] All tests pass.", "- [ ] Works at 360px.", "- [ ] No console warnings."].join("\n");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(groq({ intent: "Keep the save button visible.", motionSpecs: "", verification })));

    const body = await (await forge()).json();

    expect(body.provider).toBe("groq");
    expect(body.verification).toBe("- [ ] Save stays visible with 50 items.\n- [ ] Works at 360px.");
    expect(body.markdown).toMatch(/^## Goal\nKeep the save button visible\./);
    expect(body.markdown).not.toMatch(/npm run build|## Details/);
  });

  it("caps Groq checks at 2 and extra guardrails at 2 on top of the picked ones", async () => {
    vi.stubEnv("GROQ_API_KEY", "primary");
    vi.stubEnv("GROQ_API_KEY_BACKUP", "");
    const verification = ["- [ ] A", "- [ ] B", "- [ ] C", "- [ ] D"].join("\n");
    const guardrails = ["- G1", "- G2", "- G3", "- G4"].join("\n");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(groq({ intent: "Keep the save button visible.", motionSpecs: "", verification, guardrails })));

    const body = await (await forge({ guardrails: ["no-new-deps"] })).json();

    expect(body.verification).toBe("- [ ] A\n- [ ] B");
    expect(body.guardrails).toBe("- Do not add new dependencies.\n- G1\n- G2");
  });

  it("keeps the Groq prompt when includeVi is true and Vietnamese translation fails", async () => {
    vi.stubEnv("GROQ_API_KEY", "primary");
    vi.stubEnv("GROQ_API_KEY_BACKUP", "");
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(groq({ intent: "Keep the save button visible.", motionSpecs: "- position: sticky" }))
        .mockResolvedValue(new Response("{}", { status: 429 })),
    );

    const body = await (await forge({ includeVi: true })).json();

    expect(body.provider).toBe("groq");
    expect(body.markdown).toContain("Keep the save button visible.");
    expect(body.markdownVi).toContain("Chưa dịch được");
  });

  it("translates markdown on demand via POST /api/forge/translate", async () => {
    vi.stubEnv("GROQ_API_KEY", "primary");
    vi.stubEnv("GROQ_API_KEY_BACKUP", "");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(groq({ markdownVi: "## 1. Mục tiêu\nGiữ nút lưu." })));

    const res = await translatePOST(new Request("http://localhost/api/forge/translate", { method: "POST", body: JSON.stringify({ markdown: "## 1. Intent\nKeep save button." }) }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.markdownVi).toContain("Giữ nút lưu.");
  });

  it("filters specimens in system prompt to a compact subset instead of all 151", () => {
    const subset = selectPromptSpecimens("thêm hiệu ứng nảy lò xo khi bấm nút");
    expect(subset.length).toBeLessThanOrEqual(28);
    expect(subset.length).toBeLessThan(SPECIMENS.length);
    expect(subset.map((s) => s.id)).toContain("spring-transition");
  });
});

describe("POST /api/forge with images", () => {
  let dir = "";
  afterEach(async () => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  const PNG = "data:image/png;base64," + Buffer.from("png").toString("base64");
  const send = () =>
    POST(new Request("http://localhost/api/forge", { method: "POST", body: JSON.stringify({ rawInput: "Sửa lỗi như ảnh", images: [{ dataUrl: PNG }] }) }));

  it("feeds the vision description to the forge call and lists the saved file", async () => {
    dir = await mkdtemp(path.join(tmpdir(), "forge-route-"));
    vi.stubEnv("FORGE_UPLOAD_DIR", dir);
    vi.stubEnv("GROQ_API_KEY", "primary");
    vi.stubEnv("GROQ_API_KEY_BACKUP", "");
    const f = vi.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith("/models")) return new Response(JSON.stringify({ data: [{ id: "meta-llama/llama-4-scout-17b-16e-instruct" }] }));
      const body = JSON.parse(init.body as string);
      if (body.model.includes("scout")) return groq({ description: "Save button overlaps the footer." });
      return groq({ intent: "Fix the overlap.", motionSpecs: "- z-index" });
    });
    vi.stubGlobal("fetch", f);

    const body = await (await send()).json();

    const forgeCall = f.mock.calls.filter(([, i]) => i?.body).map(([, i]) => JSON.parse(i.body as string)).find((b) => String(b.messages[1]?.content).startsWith("Rough thought"));
    expect(forgeCall.messages[1].content).toContain("Save button overlaps the footer.");
    expect(body.provider).toBe("groq");
    expect(body.markdown).toMatch(new RegExp(`## Reference Images[\\s\\S]*\`${dir}/\\d{4}-\\d{2}-\\d{2}-[0-9a-f]{12}\\.png\` — Save button overlaps the footer\\.`));
    expect((await readdir(dir)).length).toBe(1);
  });

  it("still lists the image offline when Groq is down", async () => {
    dir = await mkdtemp(path.join(tmpdir(), "forge-route-"));
    vi.stubEnv("FORGE_UPLOAD_DIR", dir);
    vi.stubEnv("GROQ_API_KEY", "primary");
    vi.stubEnv("GROQ_API_KEY_BACKUP", "");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 503 })));

    const body = await (await send()).json();

    expect(body.provider).toBe("offline");
    expect(body.markdown).toContain("## Reference Images");
    expect(body.markdown).toContain("Could not be read automatically");
  });
});
