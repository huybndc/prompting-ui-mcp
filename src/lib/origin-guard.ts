// Blocks cross-site writes, DNS-rebinding Host spoofing, and unauthorized remote approvals.
// Allowed for general API writes:
// - safe methods (GET, HEAD, OPTIONS);
// - requests whose Host (and X-Forwarded-Host if present) is loopback or in allowedHosts;
// - requests without Origin and without cross-site/same-site Sec-Fetch-Site (curl, MCP, agents);
// - requests whose Origin host matches the request Host (or extraHosts).
//
// Stricter rules for /api/mockups/** (see isMockupReadAllowed & checkMockupWriteGuard):
// - GET also requires allowed Host and rejects Origin: null / cross-site fetches;
// - writes require allowed Host, valid same-origin Origin, application/json, AND when arriving
//   over remote/proxy, require X-Proxy-User-Login to match .studio/mockup-auth.json approvers.
// Headers alone prove nothing on this machine: guardMockupWrite also checks the calling process (caller.ts).

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

/** Loopback is always allowed. Other hosts must be configured explicitly. */
export const DEFAULT_ALLOWED_HOSTS = (process.env.ALLOWED_HOSTS ?? "")
  .split(",").map(h => h.trim()).filter(Boolean);

const IPV6_HOST_RE = /^\[([0-9a-f:]+)\](?::(\d{1,5}))?$/i;
const NAME_HOST_RE = /^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*)(?::(\d{1,5}))?$/i;

export interface ParsedHost {
  raw: string;
  hostname: string;
  port: string | null;
}

export function parseHostHeader(raw: string | null | undefined): ParsedHost | null {
  if (!raw) return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed.length > 255) return null;
  const v6 = IPV6_HOST_RE.exec(trimmed);
  if (v6) {
    const port = v6[2] ?? null;
    if (port !== null) {
      const n = Number(port);
      if (!Number.isInteger(n) || n < 1 || n > 65535) return null;
    }
    return { raw: trimmed, hostname: `[${v6[1]}]`, port };
  }
  const m = NAME_HOST_RE.exec(trimmed);
  if (!m) return null;
  const port = m[2] ?? null;
  if (port !== null) {
    const n = Number(port);
    if (!Number.isInteger(n) || n < 1 || n > 65535) return null;
  }
  return { raw: trimmed, hostname: m[1], port };
}

export function isLoopbackHost(raw: string | null | undefined): boolean {
  const p = parseHostHeader(raw);
  if (!p) return false;
  return p.hostname === "localhost" || p.hostname === "127.0.0.1" || p.hostname === "[::1]";
}

export function isLoopbackIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase();
  return clean === "127.0.0.1" || clean === "::1" || clean === "::ffff:127.0.0.1";
}

function matchSingleAllowedHost(segment: string, allowedHosts: string[]): boolean {
  const parsed = parseHostHeader(segment);
  if (!parsed) return false;
  if (isLoopbackHost(parsed.raw)) return true;
  for (const entry of allowedHosts) {
    const allow = parseHostHeader(entry);
    if (!allow) continue;
    if (allow.port) {
      if (parsed.hostname === allow.hostname && parsed.port === allow.port) return true;
    } else if (parsed.hostname === allow.hostname && (parsed.port === null || parsed.port === "443" || parsed.port === "80")) {
      return true;
    }
  }
  return false;
}

/** Check a Host or X-Forwarded-Host header against loopback + allowedHosts. */
export function isAllowedHost(raw: string | null | undefined, allowedHosts: string[] = []): boolean {
  if (!raw) return false;
  const parts = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) return false;
  return parts.every((seg) => matchSingleAllowedHost(seg, allowedHosts));
}

function normalizeEffectiveHost(headers: Headers): string | null {
  const forwarded = headers.get("x-forwarded-host");
  const primary = forwarded ? forwarded.split(",")[0] : headers.get("host");
  const parsed = parseHostHeader(primary);
  return parsed ? parsed.raw : null;
}

function sameHostAndPort(originUrl: URL, effectiveHostRaw: string): boolean {
  const eff = parseHostHeader(effectiveHostRaw);
  if (!eff) return false;
  const originHost = parseHostHeader(originUrl.host);
  if (!originHost) return false;
  if (originHost.hostname !== eff.hostname) return false;
  const originPort = originHost.port ?? (originUrl.protocol === "https:" ? "443" : originUrl.protocol === "http:" ? "80" : null);
  const effPort = eff.port ?? (originUrl.protocol === "https:" ? "443" : originUrl.protocol === "http:" ? "80" : null);
  return originPort === effPort;
}

export function isWriteAllowed(method: string, headers: Headers, extraHosts: string[] = []): boolean {
  if (SAFE.has(method.toUpperCase())) return true;
  const host = headers.get("host");
  const forwardedHost = headers.get("x-forwarded-host");
  if (!isAllowedHost(host, extraHosts)) return false;
  if (forwardedHost && !isAllowedHost(forwardedHost, extraHosts)) return false;

  const origin = headers.get("origin");
  if (!origin) {
    const site = headers.get("sec-fetch-site");
    return site !== "cross-site" && site !== "same-site";
  }
  if (origin === "null") return false;
  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(origin);
  } catch {
    return false;
  }
  const effectiveHost = normalizeEffectiveHost(headers);
  if (effectiveHost && sameHostAndPort(parsedOrigin, effectiveHost)) return true;
  const originHost = parsedOrigin.host.toLowerCase();
  return extraHosts.map((h) => h.trim().toLowerCase()).filter(Boolean).includes(originHost);
}

/** True when the request arrived through a reverse proxy / reverse proxy / non-loopback host. */
export function isRemoteRequest(headers: Headers): boolean {
  const host = headers.get("host");
  if (host && !isLoopbackHost(host)) return true;
  const xfh = headers.get("x-forwarded-host");
  if (xfh && !isLoopbackHost(xfh.split(",")[0])) return true;
  const tsLogin = headers.get("x-proxy-user-login")?.trim();
  if (tsLogin) return true;
  const proto = headers.get("x-forwarded-proto")?.trim().toLowerCase();
  if (proto === "https") return true;
  const xff = headers.get("x-forwarded-for");
  if (xff) {
    const ips = xff
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (ips.some((ip) => !isLoopbackIp(ip))) return true;
  }
  return false;
}

export type GuardResult<T = object> =
  | ({ ok: true } & T)
  | { ok: false; status: number; code: string; error: string };

export interface MockupActor {
  who: string;
  via: "loopback" | "remote";
  login?: string;
}

export interface MockupAuthStatus {
  canWrite: boolean;
  via: "loopback" | "remote";
  login?: string;
  code?: string;
  reason?: string;
}

/** Strict Host + cross-site guard for GET /api/mockups/** routes. */
export function isMockupReadAllowed(headers: Headers, allowedHosts: string[] = []): GuardResult {
  const host = headers.get("host");
  const forwardedHost = headers.get("x-forwarded-host");
  if (!isAllowedHost(host, allowedHosts)) {
    return { ok: false, status: 403, code: "host_blocked", error: "Host không được phép truy cập API mockup." };
  }
  if (forwardedHost && !isAllowedHost(forwardedHost, allowedHosts)) {
    return { ok: false, status: 403, code: "host_blocked", error: "X-Forwarded-Host không được phép." };
  }
  const site = headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (site === "cross-site") {
    return { ok: false, status: 403, code: "origin_blocked", error: "Chặn đọc API mockup từ trang khác." };
  }
  const origin = headers.get("origin");
  if (origin !== null) {
    if (origin === "null") {
      return { ok: false, status: 403, code: "origin_blocked", error: "Chặn truy cập từ khung cách ly." };
    }
    let parsedOrigin: URL;
    try {
      parsedOrigin = new URL(origin);
    } catch {
      return { ok: false, status: 403, code: "origin_blocked", error: "Origin không hợp lệ." };
    }
    const effectiveHost = normalizeEffectiveHost(headers);
    const same = effectiveHost ? sameHostAndPort(parsedOrigin, effectiveHost) : false;
    const inAllowed = matchSingleAllowedHost(parsedOrigin.host.toLowerCase(), allowedHosts);
    if (!same && !inAllowed) {
      return { ok: false, status: 403, code: "origin_blocked", error: "Origin không khớp máy chủ." };
    }
  }
  return { ok: true };
}

/** Inspect whether the current viewer (loopback or remote) is allowed to approve/write. */
export function getMockupAuthStatus(headers: Headers, approvers: string[]): MockupAuthStatus {
  if (!isRemoteRequest(headers)) {
    return { canWrite: true, via: "loopback" };
  }
  const normalizedApprovers = approvers.map((s) => s.trim().toLowerCase()).filter(Boolean);
  const login = headers.get("x-proxy-user-login")?.trim().toLowerCase() || undefined;
  if (normalizedApprovers.length === 0) {
    return {
      canWrite: false,
      via: "remote",
      login,
      code: "approvers_not_configured",
      reason: "Chưa cấu hình tài khoản Proxy được duyệt trong .studio/mockup-auth.json.",
    };
  }
  if (!login || !normalizedApprovers.includes(login)) {
    return {
      canWrite: false,
      via: "remote",
      login,
      code: "proxy_user_forbidden",
      reason: "Tài khoản Proxy này chỉ có quyền xem, không có quyền duyệt mockup.",
    };
  }
  return { canWrite: true, via: "remote", login };
}

/** Strict guard for all write endpoints under /api/mockups/**. */
export function checkMockupWriteGuard(opts: {
  headers: Headers;
  allowedHosts: string[];
  approvers: string[];
  requireJson?: boolean;
}): GuardResult<{ actor: MockupActor }> {
  const { headers, allowedHosts, approvers, requireJson = true } = opts;

  const host = headers.get("host");
  const forwardedHost = headers.get("x-forwarded-host");
  if (!isAllowedHost(host, allowedHosts)) {
    return { ok: false, status: 403, code: "host_blocked", error: "Host không được phép ghi." };
  }
  if (forwardedHost && !isAllowedHost(forwardedHost, allowedHosts)) {
    return { ok: false, status: 403, code: "host_blocked", error: "X-Forwarded-Host không được phép ghi." };
  }

  const origin = headers.get("origin");
  if (!origin || origin === "null") {
    return { ok: false, status: 403, code: "origin_blocked", error: "Bắt buộc có Origin hợp lệ để duyệt mockup." };
  }
  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(origin);
  } catch {
    return { ok: false, status: 403, code: "origin_blocked", error: "Origin không hợp lệ." };
  }
  const effectiveHost = normalizeEffectiveHost(headers);
  if (!effectiveHost || !sameHostAndPort(parsedOrigin, effectiveHost)) {
    return { ok: false, status: 403, code: "origin_blocked", error: "Origin không khớp Host." };
  }

  const site = headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (site === "cross-site" || site === "same-site") {
    return { ok: false, status: 403, code: "origin_blocked", error: "Chặn ghi chéo trang." };
  }

  if (requireJson) {
    const ct = headers.get("content-type")?.toLowerCase() ?? "";
    if (!ct.startsWith("application/json")) {
      return { ok: false, status: 415, code: "json_required", error: "Chỉ nhận Content-Type: application/json." };
    }
  }

  if (isRemoteRequest(headers)) {
    const status = getMockupAuthStatus(headers, approvers);
    if (!status.canWrite) {
      return {
        ok: false,
        status: 403,
        code: status.code ?? "proxy_user_forbidden",
        error: status.reason ?? "Không có quyền duyệt qua remote.",
      };
    }
    const displayName = headers.get("x-proxy-user-name")?.trim() || status.login || "User";
    return { ok: true, actor: { who: displayName, via: "remote", login: status.login } };
  }

  return { ok: true, actor: { who: "User", via: "loopback" } };
}
