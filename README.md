**English** | [Tiếng Việt](README.vi.md)

# Prompting UI MCP

Prompting gives coding agents two local MCP servers for UI work. An agent can find a pattern, read the implementation, then capture the result in your project at different screen sizes.

![Prompting UI MCP with a segmented chart control, toggle switches and two shader patterns from Catalog](docs/images/01-cover.png)

- **prompting-catalog** searches layouts, interactions and app kits in English or Vietnamese. It works offline after installation.[^catalog]
- **prompting-studio** captures pages, saves versions and returns screenshots to the agent for review. Add it when you need to check a running project.
- After a capture, your agent can run `studio_check` to scan the live page with Impeccable and check for small tap targets, small text in form fields and horizontal overflow on phones.

## Connect Catalog

Install Node.js 24. If you only want Catalog (no Next.js or Playwright), install its two lightweight dependencies inside `mcp/`:

```sh
cd mcp && npm install
```

Or run `npm ci` at the repository root if you also plan to use Studio. Add a stdio server to your MCP client (working directory is optional when passing the full path):

- Name - `prompting-catalog`
- Command - `node mcp/catalog.mjs` (or pass the full path without setting a working directory)

Ask your agent to try this example.

> Find a header that stays visible as the list scrolls. Read the sample code and tell me where the scroll container belongs before changing anything.

The agent can call `ui_search` with `{"query":"sticky header"}` (or pass `"explore": true` to prioritize underused patterns and avoid repeating the same components) and then `ui_get` with `{"id":"sticky-header"}`. The result includes a CSS specification, a short instruction and a `codePath` pointing to the React example. For a whole screen, use `ui_kit` with a kit ID from the search results.

![Catalog returns position: sticky and top: 0. In the sample playlist, the Track list header stays in place as Solar Echo moves up a row.](docs/images/02-catalog.png)

## Add Studio

For captures, run the local API in a separate terminal from the repository root. On Linux, install the Chromium headless shell first, or point `STUDIO_CHROMIUM` to an existing executable.

```sh
npx playwright-core install --only-shell chromium
npm run dev -- --hostname 127.0.0.1
```

Add a second stdio server (working directory is optional when passing the full path).

- Name - `prompting-studio`
- Command - `node mcp/studio.mjs` (or pass the full path without setting a working directory)
- Set `PROMPTING_URL` to `http://127.0.0.1:3000` in the MCP client. Pass the URL of the project you want to inspect to `studio_capture`.[^api]

Ask the agent to capture your page at all three sizes. In this sample playlist, the player moves above the tracks on narrower screens.

![Studio captures the same playlist at 1280 × 720, 810 × 1080 and 402 × 874. The desktop player sits beside the track list.](docs/images/03-studio.png)

To compare a page before and after a change, reuse the same `app`, `name`, `state` and device. Use `studio_list_screens` with `all: true` to find both versions and `studio_get_screen` to inspect each image.

## Suggested loop
1. Search the catalog before you design.
2. After a change, capture all three sizes.
3. Run `studio_check`, fix what it finds, capture again.
4. For bigger changes, ask a second agent to review the shots.
5. Leave mockup approval to a person. Agents only read the result.

## Local data and access

- Keep the API on loopback. Only capture pages you have permission to inspect. Screenshots and tool results may be shared with your agent provider.
- The default `.studio` directory holds logs, screenshots and review notes. To move it, set the same `STUDIO_DIR` for the API and both MCP servers.
- Use accounts you are authorized to use and follow each provider’s terms.

## License and credits

[Apache License 2.0](LICENSE) - [Notice](NOTICE) - [Third-party credits](THIRD_PARTY_NOTICES.md)

## Author

Quang Huy Dao at Chung-Ang University - huybndc@gmail.com

[^catalog]: The source tree includes the search index. Run `npm run catalog` after editing the catalog data.
[^api]: Catalog needs no HTTP service. Studio uses the API to capture and store screens. The checks run locally with Chromium and Impeccable 4.1.0. If Impeccable is outside the npx cache, set `IMPECCABLE_CLI` to the path of its CLI script.
