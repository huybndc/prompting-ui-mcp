import { densityReport } from "../../../../../mcp/density.mjs";
import { NextResponse } from "next/server";
import { readSigned } from "@/lib/caller";
import {
  DEFAULT_STATE,
  DEVICE_IDS,
  SELF_PORT,
  type DeviceId,
  cleanApp,
  cleanName,
  cleanNote,
  cleanReview,
  findSimilarNames,
  isDeviceId,
  parseBatchStates,
  parseSteps,
} from "@/lib/studio";
import { findHtmlFile } from "@/lib/studio-live";
import { capture, captureBatch, listScreens, logEvent } from "@/lib/studio-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const resolveLocalUrl = (raw: string) =>
  raw.startsWith("/") && !raw.startsWith("//") ? `http://localhost:${process.env.PORT || SELF_PORT}${raw}` : raw;

export async function POST(request: Request) {
  const t0 = Date.now();
  const body = await readSigned(request);
  const by = cleanName(body?.by) ?? undefined;
  const fail = (error: string) => {
    void logEvent({ op: "capture", ok: false, layoutWarnings: 0, by, app: body?.app, name: body?.name, state: body?.state, ms: Date.now() - t0, error });
    return NextResponse.json({ error }, { status: 400 });
  };
  const app = cleanApp(body?.app);
  const name = cleanName(body?.name);
  if (!app || !name) return fail("Thiếu tên app hoặc tên màn");
  const devices = Array.isArray(body?.devices) && body.devices.length ? body.devices : DEVICE_IDS;
  if (!devices.every(isDeviceId)) return fail(`Thiết bị hợp lệ: ${DEVICE_IDS.join(", ")}`);

  const uniqueDevices = [...new Set<DeviceId>(devices)];
  const source = body?.source === "user" ? "user" : "agent";
  const note = cleanNote(body?.note);
  const review = cleanReview(body?.review, by);
  const waitMs = Number(body?.waitMs) || undefined;
  const fullPage = body?.fullPage === true;
  const existing = await listScreens();
  const baseline = existing.find(s => s.id === body.screenId && s.app.toLowerCase() === app.toLowerCase());
  const respond = ({ screens, stepReports }: Awaited<ReturnType<typeof capture>>, warnings: string[], event: object) => {
    let layoutWarnings = 0;
    const results = screens.map(screen => {
      const report = densityReport(screen.density ?? null, baseline?.device === screen.device ? baseline.density : null);
      layoutWarnings += report.warnings.length;
      return { ...screen, layout: report.text };
    });
    void logEvent({ ...event, ok: true, by, app, name, devices: uniqueDevices, fullPage, layoutWarnings, ms: Date.now() - t0 });
    return NextResponse.json({ screens: results, stepReports, ...(warnings.length ? { warnings } : {}) });
  };
  const fileFor = (url: string) => findHtmlFile(app, url);

  if (body?.states !== undefined) {
    const batch = parseBatchStates(body.states, by);
    if (typeof batch === "string") return fail(batch);
    const baseUrl = typeof body?.url === "string" && body.url.trim() ? resolveLocalUrl(body.url.trim()) : undefined;
    const normalizedStates = batch.map((st) => ({
      ...st,
      url: st.url ? resolveLocalUrl(st.url) : undefined,
    }));
    const warnings = [
      ...new Set(normalizedStates.flatMap((st) => findSimilarNames(existing, app, name, st.state))),
    ];
    try {
      const { screens, stepReports } = await captureBatch({
        app,
        name,
        baseUrl,
        devices: uniqueDevices,
        source,
        by,
        note,
        review,
        waitMs,
        fullPage,
        states: normalizedStates,
        fileFor,
      });
      return respond({ screens, stepReports }, warnings, { op: "capture-batch", states: normalizedStates.length });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Chụp thất bại";
      return fail(msg.split("\n")[0].slice(0, 300));
    }
  }

  const rawState = cleanName(body?.state);
  const state = rawState && rawState !== DEFAULT_STATE ? rawState : undefined;
  const steps = parseSteps(body?.steps);
  if (typeof steps === "string") return fail(steps);
  const warnings = findSimilarNames(existing, app, name, state);

  try {
    const rawUrl = String(body?.url ?? "").trim();
    const { screens, stepReports } = await capture({
      app,
      name,
      state,
      url: resolveLocalUrl(rawUrl),
      devices: uniqueDevices,
      source,
      by,
      note,
      review,
      waitMs,
      fullPage,
      steps,
      fileFor,
    });
    return respond({ screens, stepReports }, warnings, { op: "capture", state, steps: steps.length });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Chụp thất bại";
    return fail(msg.split("\n")[0].slice(0, 300));
  }
}
