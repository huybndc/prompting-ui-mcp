import { NextResponse } from "next/server";
import { summarizeApps } from "@/lib/studio";
import { listScreens } from "@/lib/studio-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const app = new URL(request.url).searchParams.get("app");
  const all = await listScreens();
  const screens = (app ? all.filter((s) => s.app === app) : all).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json({ apps: summarizeApps(all), screens });
}
