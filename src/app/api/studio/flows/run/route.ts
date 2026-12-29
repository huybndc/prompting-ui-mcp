import { NextResponse } from "next/server";
import { readSigned } from "@/lib/caller";
import { DEVICE_IDS, cleanName, cleanNote, isDeviceId, type CaptureStepReport, type DeviceId, type Screen } from "@/lib/studio";
import { buildFlowRunPlan, findFlowSpec } from "@/lib/studio-flow-runner";
import { loadStudioFlows } from "@/lib/studio-flows-store";
import { capture, logEvent } from "@/lib/studio-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

type BranchRunOutcome = {
  num: string;
  patternBranch: string;
  pageName: string;
  state: string;
  status: "ok" | "skipped" | "error";
  url: string;
  stepsCount: number;
  screens?: Screen[];
  stepReports?: CaptureStepReport[];
  reason?: string;
  error?: string;
  ms: number;
};

export async function POST(request: Request) {
  const t0 = Date.now();
  const body = await readSigned(request);
  const by = cleanName(body?.by) ?? undefined;
  const app = typeof body?.app === "string" ? body.app.trim() : "";
  const flowQuery = typeof body?.flow === "string" ? body.flow.trim() : "";
  if (!app || !flowQuery) {
    return NextResponse.json({ error: "Thiếu tên app hoặc tên luồng (flow)" }, { status: 400 });
  }

  const devices = Array.isArray(body?.devices) && body.devices.length ? body.devices : DEVICE_IDS;
  if (!devices.every(isDeviceId)) {
    return NextResponse.json({ error: `Thiết bị hợp lệ: ${DEVICE_IDS.join(", ")}` }, { status: 400 });
  }

  const { flows } = await loadStudioFlows();
  const spec = findFlowSpec(flows, app, flowQuery);
  if (!spec) {
    const available = flows.filter((f) => f.app.toLowerCase() === app.toLowerCase()).map((f) => f.name);
    const hint = available.length ? ` (luồng có sẵn: ${available.join(", ")})` : "";
    return NextResponse.json({ error: `Không tìm thấy luồng "${flowQuery}" của ${app}${hint}` }, { status: 404 });
  }

  const plan = buildFlowRunPlan(spec, {
    url: typeof body?.url === "string" ? body.url : undefined,
    branches: Array.isArray(body?.branches) ? body.branches.filter((x: unknown): x is string => typeof x === "string") : undefined,
    devices: [...new Set<DeviceId>(devices)],
    fullPage: body?.fullPage === true,
    waitMs: Number(body?.waitMs) || undefined,
    includeSkipped: body?.includeSkipped === true,
  });

  const dryRun = body?.dryRun === true;
  if (dryRun) {
    return NextResponse.json({
      app: plan.app,
      flow: plan.flow,
      pattern: plan.pattern,
      url: plan.url,
      devices: plan.devices,
      fullPage: plan.fullPage,
      dryRun: true,
      plan: plan.branches,
    });
  }

  const note = cleanNote(body?.note);
  const results: BranchRunOutcome[] = [];
  let captured = 0;
  let skipped = 0;
  let failed = 0;
  let screensSaved = 0;

  for (const b of plan.branches) {
    const bt0 = Date.now();
    const stateLabel = b.state || "Mặc định";
    if (b.skipped) {
      skipped += 1;
      results.push({
        num: b.num,
        patternBranch: b.patternBranch,
        pageName: b.pageName,
        state: stateLabel,
        status: "skipped",
        url: b.url,
        stepsCount: b.steps.length,
        reason: b.skipReason,
        ms: Date.now() - bt0,
      });
      continue;
    }

    try {
      const { screens, stepReports } = await capture({
        app: plan.app,
        name: b.pageName,
        state: b.state,
        url: b.url,
        devices: plan.devices,
        source: body?.source === "user" ? "user" : "agent",
        by,
        note: note ?? `Luồng ${plan.flow} · nhánh ${b.num} (${b.patternBranch})`,
        waitMs: plan.waitMs,
        fullPage: plan.fullPage,
        steps: b.steps,
      });
      captured += 1;
      screensSaved += screens.length;
      results.push({
        num: b.num,
        patternBranch: b.patternBranch,
        pageName: b.pageName,
        state: stateLabel,
        status: "ok",
        url: b.url,
        stepsCount: b.steps.length,
        screens,
        stepReports,
        ms: Date.now() - bt0,
      });
    } catch (e) {
      failed += 1;
      const msg = e instanceof Error ? e.message.split("\n")[0].slice(0, 300) : "Chụp thất bại";
      results.push({
        num: b.num,
        patternBranch: b.patternBranch,
        pageName: b.pageName,
        state: stateLabel,
        status: "error",
        url: b.url,
        stepsCount: b.steps.length,
        error: msg,
        ms: Date.now() - bt0,
      });
    }
  }

  const totalMs = Date.now() - t0;
  void logEvent({
    op: "run_flow",
    ok: failed === 0,
    by,
    app: plan.app,
    flow: plan.flow,
    captured,
    skipped,
    failed,
    screensSaved,
    ms: totalMs,
  });

  return NextResponse.json({
    app: plan.app,
    flow: plan.flow,
    pattern: plan.pattern,
    url: plan.url,
    devices: plan.devices,
    fullPage: plan.fullPage,
    dryRun: false,
    summary: {
      total: plan.branches.length,
      captured,
      skipped,
      failed,
      screensSaved,
      ms: totalMs,
    },
    results,
  });
}
