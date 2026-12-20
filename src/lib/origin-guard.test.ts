import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { vi } from "vitest";
vi.hoisted(() => vi.stubEnv("ALLOWED_HOSTS", "desk.example.com:8443"));
import { proxy } from "@/proxy";
import {
  checkMockupWriteGuard,
  getMockupAuthStatus,
  isAllowedHost,
  isLoopbackHost,
  isMockupReadAllowed,
  isRemoteRequest,
  isWriteAllowed,
} from "./origin-guard";

const h = (o: Record<string, string>) => new Headers(o);

it("allows Desk on 8443 through the API proxy without opening other remote ports", () => {
  const host = "desk.example.com:8443";
  function check(headers: Record<string, string>) {
    return proxy(new NextRequest("http://localhost:3000/api/mockups/test/reply", {
      method: "POST", headers: { host, origin: "https://" + host, ...headers },
    }));
  }
  expect(check({}).headers.get("x-middleware-next")).toBe("1");
  expect(check({ host: "localhost:3000", "x-forwarded-host": host }).headers.get("x-middleware-next")).toBe("1");
  expect(check({ "x-forwarded-host": "desk.example.com:8444" }).status).toBe(403);
  expect(check({ origin: "https://other.example:8443" }).status).toBe(403);
});

describe("isLoopbackHost & isAllowedHost", () => {
  it("accepts loopback hosts with optional port", () => {
    expect(isLoopbackHost("localhost")).toBe(true);
    expect(isLoopbackHost("localhost:3000")).toBe(true);
    expect(isLoopbackHost("127.0.0.1:3019")).toBe(true);
    expect(isLoopbackHost("[::1]:3000")).toBe(true);
  });

  it("rejects lookalike and malformed hosts", () => {
    expect(isLoopbackHost("localhost.evil.com")).toBe(false);
    expect(isLoopbackHost("127.0.0.1.evil.com:3000")).toBe(false);
    expect(isLoopbackHost("evil.com:3000")).toBe(false);
    expect(isLoopbackHost("localhost:99999")).toBe(false);
    expect(isLoopbackHost("user@localhost:3000")).toBe(false);
    expect(isLoopbackHost("")).toBe(false);
  });

  it("matches configured remote host and rejects unlisted hosts", () => {
    const allowed = ["old.example.com"];
    expect(isAllowedHost("old.example.com", allowed)).toBe(true);
    expect(isAllowedHost("old.example.com:443", allowed)).toBe(true);
    expect(isAllowedHost("evil.com", allowed)).toBe(false);
    expect(isAllowedHost("192.0.2.6:3000", allowed)).toBe(false);
    expect(isAllowedHost("localhost:3000, evil.com", allowed)).toBe(false);
  });
});

describe("isWriteAllowed", () => {
  it("allows GET from anywhere", () => {
    expect(isWriteAllowed("GET", h({ origin: "https://evil.com", host: "localhost:3000" }))).toBe(true);
  });
  it("allows same-origin POST on loopback", () => {
    expect(
      isWriteAllowed("POST", h({ origin: "http://localhost:3000", host: "localhost:3000", "sec-fetch-site": "same-origin" })),
    ).toBe(true);
  });
  it("allows tools without Origin on loopback (curl, MCP)", () => {
    expect(isWriteAllowed("POST", h({ host: "localhost:3000" }))).toBe(true);
  });
  it("blocks DNS rebinding where Host and Origin both spoof an unlisted domain", () => {
    expect(isWriteAllowed("POST", h({ origin: "http://evil.com:3000", host: "evil.com:3000" }))).toBe(false);
    expect(isWriteAllowed("POST", h({ host: "evil.com" }))).toBe(false);
    expect(isWriteAllowed("POST", h({ host: "localhost:3000", "x-forwarded-host": "evil.com" }))).toBe(false);
  });
  it("blocks missing Host header", () => {
    expect(isWriteAllowed("POST", h({ origin: "http://localhost:3000" }))).toBe(false);
  });
  it("blocks foreign Origin", () => {
    expect(isWriteAllowed("POST", h({ origin: "https://evil.com", host: "localhost:3000" }))).toBe(false);
  });
  it("blocks cross-site fetch metadata even without Origin", () => {
    expect(isWriteAllowed("PUT", h({ host: "localhost:3000", "sec-fetch-site": "cross-site" }))).toBe(false);
  });
  it("blocks other localhost ports and null origin", () => {
    expect(isWriteAllowed("DELETE", h({ origin: "http://localhost:5173", host: "localhost:3000" }))).toBe(false);
    expect(isWriteAllowed("POST", h({ origin: "null", host: "localhost:3000" }))).toBe(false);
  });
  it("honours extra allowed hosts", () => {
    expect(
      isWriteAllowed(
        "POST",
        h({ origin: "http://127.0.0.1:6856", host: "localhost:3000", "sec-fetch-site": "same-site" }),
        ["127.0.0.1:6856"],
      ),
    ).toBe(true);
  });
});

describe("isMockupReadAllowed", () => {
  const allowed = ["old.example.com"];

  it("allows loopback and configured remote Host", () => {
    expect(isMockupReadAllowed(h({ host: "localhost:3000" }), allowed).ok).toBe(true);
    expect(isMockupReadAllowed(h({ host: "old.example.com" }), allowed).ok).toBe(true);
  });

  it("blocks unlisted Host (DNS rebinding) even on GET", () => {
    const res = isMockupReadAllowed(h({ host: "rebind.evil.com" }), allowed);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe("host_blocked");
  });

  it("blocks sandboxed iframe null Origin and cross-site fetches on GET", () => {
    expect(isMockupReadAllowed(h({ host: "localhost:3000", origin: "null" }), allowed).ok).toBe(false);
    expect(isMockupReadAllowed(h({ host: "localhost:3000", "sec-fetch-site": "cross-site" }), allowed).ok).toBe(false);
    expect(isMockupReadAllowed(h({ host: "localhost:3000", origin: "https://evil.com" }), allowed).ok).toBe(false);
  });
});

describe("checkMockupWriteGuard & Proxy identity", () => {
  const allowed = ["old.example.com"];
  const approvers = ["user@example.com"];

  it("allows direct loopback write with matching Origin and JSON content-type", () => {
    const res = checkMockupWriteGuard({
      headers: h({
        host: "localhost:3000",
        origin: "http://localhost:3000",
        "content-type": "application/json",
        "sec-fetch-site": "same-origin",
      }),
      allowedHosts: allowed,
      approvers: [],
    });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.actor.via).toBe("loopback");
  });

  it("rejects write without Origin, with null Origin, with wrong Origin, or non-JSON Content-Type", () => {
    expect(
      checkMockupWriteGuard({
        headers: h({ host: "localhost:3000", "content-type": "application/json" }),
        allowedHosts: allowed,
        approvers,
      }).ok,
    ).toBe(false);

    expect(
      checkMockupWriteGuard({
        headers: h({ host: "localhost:3000", origin: "null", "content-type": "application/json" }),
        allowedHosts: allowed,
        approvers,
      }).ok,
    ).toBe(false);

    expect(
      checkMockupWriteGuard({
        headers: h({ host: "localhost:3000", origin: "http://evil.com", "content-type": "application/json" }),
        allowedHosts: allowed,
        approvers,
      }).ok,
    ).toBe(false);

    const nonJson = checkMockupWriteGuard({
      headers: h({ host: "localhost:3000", origin: "http://localhost:3000", "content-type": "text/plain" }),
      allowedHosts: allowed,
      approvers,
    });
    expect(nonJson.ok).toBe(false);
    if (!nonJson.ok) expect(nonJson.status).toBe(415);
  });

  it("denies remote write when approvers are not configured in .studio/", () => {
    const res = checkMockupWriteGuard({
      headers: h({
        host: "old.example.com",
        origin: "https://old.example.com",
        "content-type": "application/json",
        "x-proxy-user-login": "user@example.com",
      }),
      allowedHosts: allowed,
      approvers: [],
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(403);
      expect(res.code).toBe("approvers_not_configured");
    }
  });

  it("denies remote write when X-Proxy-User-Login is missing or belongs to another account", () => {
    const missing = checkMockupWriteGuard({
      headers: h({
        host: "old.example.com",
        origin: "https://old.example.com",
        "content-type": "application/json",
      }),
      allowedHosts: allowed,
      approvers,
    });
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.code).toBe("proxy_user_forbidden");

    const wrong = checkMockupWriteGuard({
      headers: h({
        host: "old.example.com",
        origin: "https://old.example.com",
        "content-type": "application/json",
        "x-proxy-user-login": "guest@example.com",
      }),
      allowedHosts: allowed,
      approvers,
    });
    expect(wrong.ok).toBe(false);
    if (!wrong.ok) expect(wrong.code).toBe("proxy_user_forbidden");
  });

  it("allows remote write when X-Proxy-User-Login matches configured approver (case-insensitive)", () => {
    const res = checkMockupWriteGuard({
      headers: h({
        host: "old.example.com",
        origin: "https://old.example.com",
        "content-type": "application/json",
        "x-proxy-user-login": "User@example.com",
        "x-proxy-user-name": "Minh An",
      }),
      allowedHosts: allowed,
      approvers,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.actor.via).toBe("remote");
      expect(res.actor.login).toBe("user@example.com");
      expect(res.actor.who).toBe("Minh An");
    }
  });

  it("treats forwarded/proxied requests on loopback Host as remote and enforces Proxy identity", () => {
    const headers = h({
      host: "localhost:3000",
      origin: "http://localhost:3000",
      "content-type": "application/json",
      "x-forwarded-for": "192.0.2.5",
    });
    expect(isRemoteRequest(headers)).toBe(true);
    expect(checkMockupWriteGuard({ headers, allowedHosts: allowed, approvers }).ok).toBe(false);
    expect(getMockupAuthStatus(headers, approvers).canWrite).toBe(false);
  });
});
