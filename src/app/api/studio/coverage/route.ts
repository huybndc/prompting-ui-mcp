import { NextResponse } from "next/server";
import { DEVICE_IDS, isDeviceId, type DeviceId } from "@/lib/studio";
import { computeAppCoverage } from "@/lib/studio-flows";
import { loadStudioFlows } from "@/lib/studio-flows-store";
import { listScreens } from "@/lib/studio-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const app = url.searchParams.get("app")?.trim();
  const rawDevices = url.searchParams.get("devices")?.trim();

  let devices: DeviceId[] = DEVICE_IDS;
  if (rawDevices) {
    const parsed = rawDevices
      .split(",")
      .map((d) => d.trim())
      .filter(Boolean);
    if (!parsed.length || !parsed.every(isDeviceId)) {
      return NextResponse.json({ error: `Thiết bị hợp lệ: ${DEVICE_IDS.join(", ")}` }, { status: 400 });
    }
    devices = [...new Set<DeviceId>(parsed)];
  }

  const [{ flows }, screens] = await Promise.all([loadStudioFlows(), listScreens()]);

  if (app) {
    return NextResponse.json(computeAppCoverage(app, flows, screens, devices));
  }

  const appNames = [...new Set([...flows.map((f) => f.app), ...screens.map((s) => s.app)])].sort();
  return NextResponse.json({
    devices,
    apps: appNames.map((a) => computeAppCoverage(a, flows, screens, devices)),
  });
}
