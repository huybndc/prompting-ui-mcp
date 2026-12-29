// Local review on Linux. The socket lookup is adapted from the author's desktop
// tools. This separates normal API traffic from a browser, not users sharing an OS account.
import { randomUUID } from "node:crypto";
import { subscribe } from "node:diagnostics_channel";
import { readdirSync, readFileSync, readlinkSync, statSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Socket } from "node:net";
import { endianness } from "node:os";
import { basename } from "node:path";

const browser = /^(brave|chrome|chromium|chromium-browser|firefox|firefox-bin|firefox-esr|msedge|vivaldi-bin|opera)$/;
const automated = /(?:^|[\0\s])--?(remote-debugging|remote-allow|headless|enable-automation|load-extension|disable-extensions-except|marionette)/;

function installed(pid: string) {
  try {
    const link = `/proc/${pid}/exe`;
    const exe = readlinkSync(link).replace(/ \(deleted\)$/, "");
    if (!browser.test(basename(exe))) return;
    const file = statSync(link);
    if (file.uid === 0 && !(file.mode & 0o022)) return exe;
  } catch { /* exited or inaccessible */ }
}

// /proc/net/tcp{,6} stores each 32-bit address word in host byte order.
function peer(socket: Socket) {
  const { remoteAddress, remotePort, localAddress, localPort } = socket;
  const addr = (ip?: string) => ip?.replace(/^::ffff:/, "");
  const ip = addr(remoteAddress);
  if (!remotePort || !localPort || ip !== addr(localAddress) || (ip !== "127.0.0.1" && ip !== "::1")) return;
  const little = endianness() === "LE";
  const v4 = little ? "0100007F" : "7F000001";
  const v6 = "0".repeat(24) + (little ? "01000000" : "00000001");
  const mapped = "0".repeat(16) + (little ? "FFFF0000" : "0000FFFF") + v4;
  const tables = ip === "::1" ? [["tcp6", v6]] : [["tcp", v4], ["tcp6", mapped]];
  for (const [table, address] of tables) {
    const endpoint = (port: number) => address + ":" + port.toString(16).toUpperCase().padStart(4, "0");
    let rows;
    try { rows = readFileSync("/proc/net/" + table, "utf8").split("\n"); } catch { continue; }
    for (const row of rows) {
      const c = row.trim().split(/\s+/);
      if (c[1] === endpoint(remotePort) && c[2] === endpoint(localPort) && c[3] === "01" && Number(c[9]) > 0)
        return `socket:[${c[9]}]`;
    }
  }
}

function localBrowser(socket: Socket): boolean {
  try {
    const target = peer(socket);
    if (!target) return false;
    for (const pid of readdirSync("/proc").filter(p => /^\d+$/.test(p))) {
      const exe = installed(pid);
      if (!exe) continue;
      const dir = `/proc/${pid}/fd`;
      let fds;
      try { fds = readdirSync(dir); } catch { continue; }
      if (!fds.some(fd => {
        try { return readlinkSync(dir + "/" + fd) === target; } catch { return false; }
      })) continue;
      // The network service can inherit a socket from the browser's main process.
      for (let p = pid; ; ) {
        if (automated.test(readFileSync(`/proc/${p}/cmdline`, "utf8"))) return false;
        const parent = /^PPid:\s+(\d+)/m.exec(readFileSync(`/proc/${p}/status`, "utf8"))?.[1];
        if (!parent || parent === p) return false;
        if (installed(parent) !== exe) return true;
        p = parent;
      }
    }
  } catch { /* fail closed if the process exits during inspection */ }
  return false;
}

const MARK = "x-prompting-caller";
const shared = globalThis as { __promptingCallers?: Map<string, Socket> };

// Next bundles instrumentation and routes separately. Link them only for the
// lifetime of this response, overwriting any marker supplied by the client.
export function trackCallers() {
  if (shared.__promptingCallers) return;
  const sockets = shared.__promptingCallers = new Map<string, Socket>();
  subscribe("http.server.request.start", message => {
    const { request, response } = message as { request: IncomingMessage; response: ServerResponse };
    const id = randomUUID();
    sockets.set(id, request.socket);
    response.once("close", () => sockets.delete(id));
    request.headers[MARK] = id;
  });
}

export async function whoCalls(headers: Headers, remote: boolean) {
  const socket = shared.__promptingCallers?.get(headers.get(MARK) ?? "");
  if (remote || !headers.get("origin") || !socket || process.platform !== "linux") return "other";
  return localBrowser(socket) ? "user" : "other";
}

export async function readSigned(request: Request) {
  const text = await request.text().catch(() => "");
  const trusted = (await whoCalls(request.headers, false)) === "user";
  try {
    return JSON.parse(text, (key, value) =>
      !trusted && (key === "by" || key === "source") && typeof value === "string" && value.trim().toLowerCase() === "user" ? undefined : value);
  } catch {
    return null;
  }
}
