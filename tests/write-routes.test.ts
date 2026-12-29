// Every write route must say who may call it. A new one that is not declared here turns this red.
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const src = path.resolve(__dirname, "../src");
const api = path.join(src, "app/api");
const home = mkdtempSync(path.join(tmpdir(), "write-routes-"));

beforeAll(() => {
  // Read when the modules load. Nothing here may reach User's data, Desk or an AI provider.
  for (const name of ["UI_LAB_DIR", "STUDIO_DIR", "DESK_SPEC_DIR", "PROJECTS_ROOT", "UI_LAB_STATE"]) vi.stubEnv(name, path.join(home, name));
  vi.stubEnv("UI_LAB_GAC", path.join(home, "none.py"));
  vi.stubEnv("DESK_API_URL", "http://127.0.0.1:1");
});
afterAll(() => {
  vi.unstubAllEnvs();
  rmSync(home, { recursive: true, force: true });
});

/** User presses it; an agent gets 403 whatever headers it types. The body is one the route would accept. */
const user = (body: unknown) => ({ body });
/** Agents call it too: say who. */
const agent = (callers: string) => ({ callers });

const id = "0123456789abcdef";
const ROUTES: Record<string, ReturnType<typeof user> | ReturnType<typeof agent>> = {
  "POST /mockups/files/[id]/approve": user({ expectedName: "a.png" }),
  "DELETE /mockups/files/[id]/approve": user({ expectedName: "a.png" }),
  "POST /mockups/files/[id]/hidden": user({ hidden: true }),
  "POST /mockups/[id]/hidden": user({ hidden: true }),
  "POST /mockups/[id]/reply": user({ choice: "Bản 1", note: "", recipientId: "h" }),
  "POST /mockups/[id]/requests": user({ scope: "task", text: "x" }),
  "DELETE /mockups/[id]/requests": user({ requestId: "x" }),
  "PUT /mockups/[id]/answers": user({ questionId: "q", optionIndex: 0 }),
  "POST /mockups/cleanup": user({ ids: [id] }),
  "POST /desk": user({ markdown: "x" }),
  "POST /desk/session": user({ requestId: "12345678", markdown: "x", projectPath: "x" }),
  "PUT /studio/prefs": user({ presets: [] }),
  "PUT /studio/live": user({ app: "Demo", root: "http://localhost:5173" }),
  "POST /studio/live/open": user({ app: "Demo" }),
  "POST /forge": agent("Assistant (voiceapp/forge.py), Desk (/api/mockups/forge checks User first)"),
  "POST /forge/translate": agent("writes nothing"),
  "POST /specimen-search": agent("writes nothing"),
  "POST /project-scan": agent("writes nothing"),
  "POST /studio/capture": agent("MCP studio_capture"),
  "POST /studio/flows/run": agent("MCP studio_run_flow"),
  "POST /studio/screens": agent("MCP studio_upload"),
  "DELETE /studio/screens": agent("MCP studio_delete"),
  "DELETE /studio/screens/[id]": agent("same as studio_delete, one screen"),
  "PATCH /studio/screens/[id]": agent("MCP studio_review"),
};

type Handler = (request: Request, context: { params: Promise<object> }) => Promise<Response>;
const load = (route: string): Promise<Record<string, Handler>> => import(path.join(api, route, "route.ts"));

/** All a script can do: copy every header the page sends, and guess the server's own mark. */
const forged = { host: "localhost:3000", origin: "http://localhost:3000", "sec-fetch-site": "same-origin", "content-type": "application/json", "x-prompting-caller": "1" };
const phone = {
  ...forged, origin: "https://desk.example.com:8443", "x-forwarded-host": "desk.example.com:8443",
  "x-forwarded-proto": "https", "x-forwarded-for": "198.51.100.24", "x-proxy-user-login": "owner@example.com",
};
const send = async (key: string, body: unknown, headers: Record<string, string> = forged) => {
  const [method, route] = key.split(" ");
  return (await load(route.split("?")[0]))[method](
    new Request(`http://localhost:3000/api${route}`, { method, headers, body: JSON.stringify(body) }), { params: Promise.resolve({ id }) });
};

it("declares who may call every write route", async () => {
  const files = readdirSync(api, { recursive: true, encoding: "utf8" }).filter((f) => /(^|\/)route\.[a-z]+$/.test(f));
  const found: string[] = [];
  for (const file of files) {
    const route = "/" + path.dirname(file);
    for (const name of Object.keys(await load(route))) if (["POST", "PUT", "PATCH", "DELETE"].includes(name)) found.push(`${name} ${route}`);
  }
  expect(found.sort()).toEqual(Object.keys(ROUTES).sort());
  // The other ways Next.js accepts a write.
  const elsewhere = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((f) => /\.[jt]sx?$/.test(f))
    .filter((f) => /^pages\/api\//.test(f) || (/(^|\/)route\.[a-z]+$/.test(f) && !f.startsWith("app/api/")) || /^\s*["']use server["']/m.test(readFileSync(path.join(src, f), "utf8")));
  expect(elsewhere).toEqual([]);
});

describe("routes only User may use", async () => {
  const { mkdir, writeFile } = await import("node:fs/promises");
  beforeAll(async () => {
    await mkdir(path.join(home, "STUDIO_DIR"), { recursive: true });
    await writeFile(path.join(home, "STUDIO_DIR/mockup-auth.json"), JSON.stringify({ approvers: ["owner@example.com"], allowedHosts: ["desk.example.com:8443"] }));
  });
  for (const [key, rule] of Object.entries(ROUTES)) {
    if (!("body" in rule)) continue;
    it(`${key} refuses a script that types the page's headers`, async () => {
      expect((await send(key, rule.body)).status).toBe(403);
    });
    it(`${key} refuses a script that types the phone's headers`, async () => {
      expect((await send(key, rule.body, phone)).status).toBe(403);
    });
  }
});

it("keeps agents from signing the library as User", async () => {
  const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  const upload = (by: string, source?: string) => send("POST /studio/screens", { app: "Demo", name: "Màn", device: "desktop", png, by, source, review: { comment: "ổn", by } });
  const fake = (await (await upload(" user", "user")).json()).screen;
  expect(fake.source).toBe("agent");
  expect(fake.by).toBeUndefined();
  expect(fake.review.by).toBeUndefined();
  const honest = (await (await upload("claude")).json()).screen;
  expect(honest).toMatchObject({ source: "agent", by: "claude", review: { by: "claude" } });
  await send("DELETE /studio/screens?app=Demo&name=Khong-co&by=User", {});
  await vi.waitFor(() => expect(readFileSync(path.join(home, "STUDIO_DIR/log.jsonl"), "utf8")).toContain('"op":"delete"'));
  expect(readFileSync(path.join(home, "STUDIO_DIR/log.jsonl"), "utf8")).not.toMatch(/"by":"user"/i);
});
