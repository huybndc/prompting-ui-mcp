import http from "node:http";
import type { AddressInfo } from "node:net";
import { expect, it } from "vitest";
import { trackCallers, whoCalls } from "./caller";

it("overwrites supplied markers and refuses non-browser clients on real sockets", async () => {
  trackCallers();
  const server = http.createServer(async (req, res) => {
    const headers = new Headers(req.headers as Record<string, string>);
    res.end(JSON.stringify({ who: await whoCalls(headers, false), mark: headers.get("x-prompting-caller") }));
  });
  await new Promise<void>(done => server.listen(0, "127.0.0.1", done));
  try {
    const origin = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
    const headers = { origin, "x-prompting-caller": "mine" };
    const first = await (await fetch(origin, {headers})).json();
    expect(first.who).toBe("other");
    expect(first.mark).toMatch(/^[0-9a-f-]{36}$/);
    const replay = new Headers({origin, "x-prompting-caller": first.mark});
    expect(await whoCalls(replay, false)).toBe("other");
    expect(await whoCalls(replay, true)).toBe("other");
  } finally { server.close(); }
});
