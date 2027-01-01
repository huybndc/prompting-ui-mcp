**English** | [Tiếng Việt](README.vi.md)

# Prompting UI MCP (v0.5.0)

Prompting gives coding agents two local MCP servers for UI work. An agent can find a pattern, read the implementation, capture the result at different screen sizes, and run automated layout/mobile checks without needing a separate web server.

![Prompting UI MCP with a segmented chart control, toggle switches and two shader patterns from Catalog](docs/images/01-cover.png)

[![Prompting in motion - A viewfinder finds a pattern, assembles four apps, then catches overlapping text, a tiny button, overflow, a clipped accent and an off-center label](docs/images/prompting-intro.webp)](docs/images/prompting-intro.mp4)

[Watch the 43-second intro with sound](docs/images/prompting-intro.mp4). The specimens come from Catalog, and Studio caught all five planted issues. Prompting reports issues. Your agent makes the fixes.[^music]

- **prompting-catalog** searches 37 layouts, 161 specimens, 29 app kits, 15 templates and 12 UI resources in English or Vietnamese, suggests matching kinds when a filtered search is empty, and returns tested `behavior` edge-case rules in `ui_get` for 17 interactive patterns.[^behavior] Works offline after installation.[^catalog]
- **prompting-studio** captures pages at 3 device sizes, saves versions, tracks flow coverage, and returns screenshots for review. **Runs standalone in-process on Node.js 24** - no Next.js dev server required (automatically uses `PROMPTING_URL` if the `/studio` web viewer is running).
- **studio_check & CLI gate** scan live pages with Impeccable + phone checks (tap targets, input font size, horizontal overflow, overlap, off-center labels and icons, Vietnamese diacritics clipping/collision, console errors), rank the **top 3 fixes to address first**, and ship a standalone CLI gate (`mcp/studio-gate.mjs`) for CI or agent acceptance hooks.

## Connect Catalog

Install Node.js 24. If you only want Catalog (no Next.js or Playwright), install its two lightweight dependencies inside `mcp/`:

```sh
cd mcp && npm install
```

Or run `npm ci` at the repository root if you also plan to use Studio. Add a stdio server to your MCP client (working directory is optional when passing the full path):

- Name - `prompting-catalog`
- Command - `node mcp/catalog.mjs`

Ask your agent to try this example.

> Find a header that stays visible as the list scrolls. Read the sample code and tell me where the scroll container belongs before changing anything.

The agent calls `ui_search` with `{"query":"sticky header"}` (or `"explore": true` to prioritize underused patterns) and then `ui_get` with `{"id":"sticky-header"}`. The result includes a CSS specification, a short instruction and a `codePath` pointing to the React example. For a whole screen, use `ui_kit` with a kit ID from the search results.

![Catalog returns position: sticky and top: 0. In the sample playlist, the Track list header stays in place as Solar Echo moves up a row.](docs/images/02-catalog.png)

## Add Studio (Standalone or with `/studio` viewer)

Install root dependencies and Chromium headless shell (or point `STUDIO_CHROMIUM` to an existing Chromium binary):

```sh
npm ci
npx playwright-core install --only-shell chromium
```

Add the second stdio server to your MCP client (working directory is optional when passing the full path):

- Name - `prompting-studio`
- Command - `node mcp/studio.mjs`
- **No dev server needed:** on Node.js 24, `prompting-studio` automatically runs in-process when `PROMPTING_URL` is not running, with cross-process file locking on `.studio/index.json` so multiple agents can capture safely in parallel.[^api]
- **Optional web viewer:** if you want to browse saved screenshots and review mockups in a browser at `/studio`, start `npm run dev -- --hostname 127.0.0.1` and set `PROMPTING_URL=http://127.0.0.1:3000`.

![Studio captures the same playlist at 1280 × 720, 810 × 1080 and 402 × 874. The desktop player sits beside the track list.](docs/images/03-studio.png)

To compare a page before and after a change, reuse the same `app`, `name`, `state` and device. Use `studio_list_screens` with `all: true` to find both versions and `studio_get_screen` to inspect each image.

## CLI Gate (`studio-gate.mjs`)

Run the same `studio_check` checks directly from a terminal, pre-push hook, or CI step (exits `0` when clean, `1` on blocking findings or HTTP 4xx/5xx, `2` on invalid input/runtime):

```sh
node mcp/studio-gate.mjs --url http://127.0.0.1:5173/dashboard --fail-on error
```

## Suggested loop
1. Search the catalog before you design (`ui_search`, `ui_get`, `ui_kit`).
2. After a change, capture all three sizes (`studio_capture`).
3. Run `studio_check` (or `mcp/studio-gate.mjs`), fix the top 3 prioritized issues, and capture again.
4. For bigger changes, ask a second agent to review the shots.
5. Leave mockup approval to a person. Agents only read the result (`studio_review_queue`).

## Local data and access

- To approve mockups, save presets or change live preview settings, open Studio directly on the Linux host in a system-installed browser without automation or remote debugging. Studio checks the connection through `/proc`. These writes are blocked on other platforms and through proxies. MCP capture and review notes still work. Use a separate OS account for untrusted agents.
- Keep the API and captured targets on loopback (or explicit `STUDIO_ALLOWED_HOSTS`). Only capture pages you have permission to inspect.
- The default `.studio` directory inside the repository holds logs, screenshots and review notes regardless of working directory. To move it, set the same `STUDIO_DIR` for both MCP servers and the optional web viewer.
- See `docs/prompting-features.md` for the full feature and MCP tool inventory.

## License and credits

[Apache License 2.0](LICENSE) - [Notice](NOTICE) - [Third-party credits](THIRD_PARTY_NOTICES.md)

## Author

Quang Huy Dao at Chung-Ang University - huybndc@gmail.com

[^catalog]: The source tree includes `mcp/catalog.json` (verified by `mcp/catalog-integrity.test.mjs`). Run `npm run catalog` after editing catalog sources.
[^behavior]: In our own tests, pages built by two coding agents passed 97 of 124 hard drag and swipe checks without these rules and 124 of 124 with them. The checks target the cases the rules describe. Rules for pattern groups that missed our bar were left out.
[^music]: Music generated with Google Lyria.
[^api]: Standalone mode requires Node.js >= 22.15 (Node 24 recommended). Checks run locally with Chromium and Impeccable 4.1.0; if Impeccable is outside the npx cache, set `IMPECCABLE_CLI` to its CLI path.
