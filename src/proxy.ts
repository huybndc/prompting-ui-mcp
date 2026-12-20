import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_ALLOWED_HOSTS, isWriteAllowed } from "@/lib/origin-guard";

const extra = [
  ...DEFAULT_ALLOWED_HOSTS,
  ...(process.env.PROMPTING_ALLOWED_ORIGINS ?? "").split(","),
  ...(process.env.PROMPTING_ALLOWED_HOSTS ?? "").split(","),
];

export function proxy(req: NextRequest) {
  if (!isWriteAllowed(req.method, req.headers, extra)) {
    return NextResponse.json({ error: "cross-origin write blocked" }, { status: 403 });
  }
  return NextResponse.next();
}

export const config = { matcher: "/api/:path*" };
