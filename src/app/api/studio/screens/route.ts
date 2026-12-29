import { NextResponse } from "next/server";
import { readSigned } from "@/lib/caller";
import {
  DEFAULT_STATE,
  MAX_PNG_BYTES,
  cleanApp,
  cleanName,
  cleanNote,
  cleanReview,
  findSimilarNames,
  isDeviceId,
  selectScreensToDelete,
  type DeviceId,
} from "@/lib/studio";
import { addScreen, listScreens, logEvent, removeScreens } from "@/lib/studio-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Upload a PNG made elsewhere (e.g. an agent driving Playwright through a multi-step flow). */
export async function POST(request: Request) {
  const body = await readSigned(request);
  const by = cleanName(body?.by) ?? undefined;
  const fail = (error: string) => {
    void logEvent({ op: "upload", ok: false, by, app: body?.app, name: body?.name, state: body?.state, error });
    return NextResponse.json({ error }, { status: 400 });
  };
  const app = cleanApp(body?.app);
  const name = cleanName(body?.name);
  if (!app || !name) return fail("Thiếu tên app hoặc tên màn");
  const rawState = cleanName(body?.state);
  const state = rawState && rawState !== DEFAULT_STATE ? rawState : undefined;
  if (!isDeviceId(body?.device)) return fail("Thiết bị không hợp lệ");
  if (typeof body?.png !== "string" || body.png.length > (MAX_PNG_BYTES * 4) / 3 + 4) return fail("Thiếu ảnh hoặc ảnh quá lớn");
  const png = Buffer.from(body.png.replace(/^data:image\/png;base64,/, ""), "base64");
  const review = cleanReview(body?.review, by);
  const existing = await listScreens();
  const warnings = findSimilarNames(existing, app, name, state);
  try {
    const screen = await addScreen(
      {
        app,
        name,
        state,
        device: body.device,
        source: body?.source === "user" ? "user" : "agent",
        by,
        url: typeof body?.url === "string" ? body.url.slice(0, 500) : undefined,
        note: cleanNote(body?.note),
        ...(review ? { review } : {}),
      },
      png,
    );
    void logEvent({ op: "upload", ok: true, by, app, name, state, devices: [screen.device] });
    return NextResponse.json({ screen, ...(warnings.length ? { warnings } : {}) });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Lưu thất bại");
  }
}

/** Delete screens by id, ids, or app + name/state/device filter (never wipes a whole app accidentally). */
export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const body = await readSigned(request);
  const query = url.searchParams.get("by");
  // User's name counts only in the body, where readSigned has checked that it is his browser.
  const by = cleanName(body?.by ?? (query?.trim().toLowerCase() === "user" ? null : query)) ?? undefined;

  const rawDevice = body?.device ?? url.searchParams.get("device") ?? undefined;
  const filter = {
    id: typeof body?.id === "string" ? body.id : url.searchParams.get("id") ?? undefined,
    ids: Array.isArray(body?.ids) ? body.ids.filter((x: unknown): x is string => typeof x === "string") : undefined,
    app: typeof body?.app === "string" ? body.app : url.searchParams.get("app") ?? undefined,
    name: typeof body?.name === "string" ? body.name : url.searchParams.get("name") ?? undefined,
    state: typeof body?.state === "string" ? body.state : url.searchParams.get("state") ?? undefined,
    device: rawDevice as DeviceId | undefined,
  };

  const all = await listScreens();
  const matched = selectScreensToDelete(all, filter);
  if (typeof matched === "string") {
    void logEvent({ op: "delete", ok: false, by, filter, error: matched });
    return NextResponse.json({ error: matched }, { status: 400 });
  }

  const deleted = await removeScreens(matched.map((s) => s.id));
  void logEvent({ op: "delete", ok: true, by, count: deleted.length, ids: deleted.map((s) => s.id) });
  return NextResponse.json({ deleted: deleted.length, screens: deleted });
}
