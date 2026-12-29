import { NextResponse } from "next/server";
import { guardMockupWrite } from "@/lib/mockups-store";
import { cleanApp, checkCaptureUrl, liveCandidates, pickLive } from "@/lib/studio";
import { fileSrc, findHtmlFile, isOriginUp, launcherFor, readLauncher, servablePath, servableRoots } from "@/lib/studio-live";
import { allowedHosts, listScreens, logEvent, readPrefs, setAppRoot } from "@/lib/studio-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Where "Chạy thật" should point now: the file on disk, the saved URL, the app's root address, or "dead". */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const app = cleanApp(q.get("app")) ?? "";
  const url = q.get("url")?.trim() ?? "";
  const id = q.get("id");

  const [launcher, prefs, screens] = await Promise.all([readLauncher(), readPrefs(), id ? listScreens() : Promise.resolve([])]);
  const project = app ? launcherFor(launcher, app) : undefined;
  const root = (app && prefs.roots[app]) || (project?.port ? `http://localhost:${project.port}` : null);

  const screen = id ? screens.find((s) => s.id === id && s.url === url) : undefined;
  let file: string | null = null;
  if (screen?.file) file = await servablePath(screen.file, await servableRoots(launcher));
  if (!file && app) file = await findHtmlFile(app, url, launcher);

  const cands = liveCandidates(url, { fileSrc: file ? fileSrc(file, url) : null, root });
  const origins = [...new Set(cands.map((c) => c.check).filter((o): o is string => !!o))];
  const up = new Set((await Promise.all(origins.map(async (o) => ((await isOriginUp(o)) ? o : null)))).filter(Boolean));
  const choice = pickLive(cands, (o) => up.has(o));
  if (!choice) return NextResponse.json({ error: "Chỉ xem được trang chạy trên máy này, dạng http://localhost:PORT/…" }, { status: 400 });
  return NextResponse.json({ ...choice, app, root, launcher: project ? project.name : null });
}

/** Saves the app's root address ({ app, root }); root null forgets it. */
export async function PUT(request: Request) {
  const guard = await guardMockupWrite(request);
  if (!guard.ok) return NextResponse.json({ error: guard.error, code: guard.code }, { status: guard.status });
  const body = await request.json().catch(() => null);
  const app = cleanApp(body?.app);
  if (!app) return NextResponse.json({ error: "Thiếu tên app" }, { status: 400 });
  let root: string | null = null;
  if (body?.root !== null && body?.root !== undefined && String(body.root).trim()) {
    const raw = String(body.root).trim();
    const u = checkCaptureUrl(/^https?:\/\//i.test(raw) ? raw : `http://${raw}`, allowedHosts());
    if (!u) return NextResponse.json({ error: "Địa chỉ phải là app trên máy này, vd http://localhost:5173" }, { status: 400 });
    root = u.origin;
  }
  const prefs = await setAppRoot(app, root);
  void logEvent({ op: "live-root", ok: true, app, root });
  return NextResponse.json({ app, root: prefs.roots[app] ?? null });
}
