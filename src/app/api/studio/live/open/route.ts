import { spawn } from "node:child_process";
import { NextResponse } from "next/server";
import { guardMockupWrite } from "@/lib/mockups-store";
import { isLoopbackHost, isRemoteRequest } from "@/lib/origin-guard";
import { cleanApp } from "@/lib/studio";
import { LAUNCHER_ENGINE, launcherFor, readLauncher } from "@/lib/studio-live";
import { logEvent } from "@/lib/studio-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SAFE_NAME = /^[\p{L}\p{N} ._-]{1,60}$/u;

/** "Mở <app>": asks the Launcher to start a project listed in projects.json. Only from this machine. */
export async function POST(request: Request) {
  if (!isLoopbackHost(request.headers.get("host")) || isRemoteRequest(request.headers)) {
    return NextResponse.json({ error: "Chỉ mở app được từ trình duyệt trên máy Windows." }, { status: 403 });
  }
  const guard = await guardMockupWrite(request);
  if (!guard.ok) return NextResponse.json({ error: guard.error, code: guard.code }, { status: guard.status });
  const body = await request.json().catch(() => null);
  const app = cleanApp(body?.app);
  const project = app ? launcherFor(await readLauncher(), app) : undefined;
  if (!project || !SAFE_NAME.test(project.name)) {
    return NextResponse.json({ error: "App này không có trong Launcher." }, { status: 404 });
  }
  // serve-hidden keeps running while the app runs, so hand it to Windows the way engine.ps1 itself does.
  const inner = `-NoLogo -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "${LAUNCHER_ENGINE}" serve-hidden "${project.name}"`;
  const cmd = `Start-Process -FilePath powershell.exe -WindowStyle Hidden -ArgumentList '${inner}'`;
  const ok = await new Promise<boolean>((resolve) => {
    try {
      const child = spawn("powershell.exe", ["-NoLogo", "-NoProfile", "-NonInteractive", "-Command", cmd], {
        detached: true,
        stdio: "ignore",
      });
      child.once("error", () => resolve(false));
      child.once("spawn", () => {
        child.unref();
        resolve(true);
      });
    } catch {
      resolve(false);
    }
  });
  void logEvent({ op: "live-open", ok, app: project.name });
  if (!ok) return NextResponse.json({ error: "Không gọi được Launcher (powershell.exe)." }, { status: 500 });
  return NextResponse.json({ app: project.name, port: project.port ?? null }, { status: 202 });
}
