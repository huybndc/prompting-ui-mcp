# Third-party notices

Prompting includes or adapts code from the projects below. Their licences require keeping this notice.

## Impeccable 4.1.0 - Apache License 2.0

[Impeccable](https://github.com/pbakaus/impeccable) - Copyright 2025 Paul Bakaus. Studio runs the separately installed `impeccable detect` CLI. The CLI is not bundled with Prompting. [License](https://www.apache.org/licenses/LICENSE-2.0).

## Paper Shaders - Apache License 2.0
- Source: https://github.com/paper-design/shaders (npm `@paper-design/shaders-react`)
- Used in: `src/components/specimens/shaders.tsx` (installed as a dependency, not modified).
- Licence text: https://www.apache.org/licenses/LICENSE-2.0 - Copyright Paper Design.

## Magic UI - MIT License
- Source: https://github.com/magicuidesign/magicui - https://magicui.design
- Adapted in: `src/components/specimens/magic.tsx` (Text Reveal, Scroll Based Velocity, Animated Beam, Animated List, Orbiting Circles, Meteors, Retro Grid, Flickering Grid, Hyper Text, Sparkles Text, Shine Border, Neon Gradient Card, Ripple, Morphing Text, Particles, Icon Cloud, Globe - rewritten for the specimen stage with framer-motion / canvas).
- Copyright (c) Magic UI.

## HyperUI - MIT License
- Source: https://github.com/markmead/hyperui - https://www.hyperui.dev
- Adapted in: `src/lib/appkit-blocks.ts` group "Landing & Điều hướng" (announcement, header with mega menu, mobile menu, logo cloud, FAQ, CTA) and its `ak-` styles in `src/components/studio/appkit/appkit.css`.
- Copyright (c) Mark Mead.

## Fragma UI - MIT License
- Source: https://github.com/minh-kendo25/Fragma-UI
- Referenced in: IME composition Enter-guard and fullwidth digit notes in `src/data/specimens.ts`, and the single Tab-stop radio-group rule for `segmented-control` in `mcp/behavior.mjs`. Wording is original; no source code was copied.
- [Fragma UI examples](https://github.com/minh-kendo25/Fragma-UI/tree/c5887de845eac58268fde408c954eff5f1df14dc/src/pieces) - FilmContact and PrismFinder informed the thumbnail and caption checks for `layout-compare`. PhotoStack and FolioStack inspired the edge visibility and return-to-image checks for `lightbox-zoom`. No code or assets copied.
- Copyright (c) 2026 Fragma UI contributors.

### MIT License (applies to Magic UI, HyperUI and Fragma UI parts)
Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Fonts

Next.js downloads these fonts from Google Fonts at build time and serves them locally. Each family uses the [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/). Follow the family links for the original notices and license texts.

- [Plus Jakarta Sans](https://github.com/google/fonts/blob/main/ofl/plusjakartasans/OFL.txt) - Copyright 2020 The Plus Jakarta Sans Project Authors
- [Newsreader](https://github.com/google/fonts/blob/main/ofl/newsreader/OFL.txt) - Copyright 2020 The Newsreader Project Authors
- [JetBrains Mono](https://github.com/google/fonts/blob/main/ofl/jetbrainsmono/OFL.txt) - Copyright 2020 The JetBrains Mono Project Authors
- [Be Vietnam Pro](https://github.com/google/fonts/blob/main/ofl/bevietnampro/OFL.txt) - Copyright 2021 The Be Vietnam Pro Project Authors
- [Inter](https://github.com/google/fonts/blob/main/ofl/inter/OFL.txt) - Copyright 2020 The Inter Project Authors
- [Space Grotesk](https://github.com/google/fonts/blob/main/ofl/spacegrotesk/OFL.txt) - Copyright 2020 The Space Grotesk Project Authors

## README images

The images use Plus Jakarta Sans, Inter, JetBrains Mono and Lucide icons. The cover and the sample playlist feature effects rendered with Paper Shaders. The playlist uses fictional tracks and artists.

## Intro film

The film uses Prompting specimens and App Kit blocks with sample data, Inter, Cascadia Mono (SIL Open Font License 1.1) and Lucide icons. Music generated with Google Lyria. Sound recordings by HeinzBBQ, diako93 and aGreenGuy on Freesound (CC0 1.0).

## Libraries and data

- Next.js, React, React DOM, server-only and Framer Motion (MIT) render the interface.
- [Lucide React](https://github.com/lucide-icons/lucide/blob/main/LICENSE) supplies icons under ISC, with Feather-derived icons under MIT.
- The Model Context Protocol SDK and Zod (MIT) handle tool calls and input validation.
- Playwright Core (Apache-2.0) controls Chromium for captures.
- [Sharp](https://github.com/lovell/sharp) (Apache-2.0) generates WebP previews. It dynamically loads [libvips](https://github.com/libvips/libvips) via platform packages from [sharp-libvips](https://github.com/lovell/sharp-libvips) (LGPL-3.0-or-later). npm installs the binaries separately. This source tree does not include them.
- [caniuse-lite](https://github.com/browserslist/caniuse-lite) contains compressed browser support data from [Can I use](https://caniuse.com/) by Alexis Deveria and contributors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Prompting uses the package unchanged.
- Tailwind CSS, its PostCSS plugin, Vitest and the TypeScript declarations for React and Node.js use MIT. TypeScript uses Apache-2.0.

## Services and references

- [Groq](https://console.groq.com/docs/overview) provides optional text, image and speech processing. [Free Dictionary API](https://dictionaryapi.dev/) provides pronunciation links. Each service has its own terms.
- [Taste Brain](https://taste-brain.eziominh.workers.dev/) inspired the structure of the style guidelines. The wording is original. No images or specifications were copied.

## Dependency inventory

The lockfile lists the exact versions, package sources and integrity values. The list below includes optional platform packages and development tools. Each package keeps its own license.

### 0BSD

- `tslib 2.8.1`
- `tslib 2.9.1`

### Apache-2.0

- `@img/sharp-darwin-arm64 0.35.5`
- `@img/sharp-darwin-x64 0.35.5`
- `@img/sharp-freebsd-wasm32 0.35.5`
- `@img/sharp-linux-arm 0.35.5`
- `@img/sharp-linux-arm64 0.35.5`
- `@img/sharp-linux-ppc64 0.35.5`
- `@img/sharp-linux-riscv64 0.35.5`
- `@img/sharp-linux-s390x 0.35.5`
- `@img/sharp-linux-x64 0.35.5`
- `@img/sharp-linuxmusl-arm64 0.35.5`
- `@img/sharp-linuxmusl-x64 0.35.5`
- `@img/sharp-webcontainers-wasm32 0.35.5`
- `@paper-design/shaders 0.0.82`
- `@paper-design/shaders-react 0.0.82`
- `@swc/helpers 0.5.23`
- `@typescript/typescript-aix-ppc64 7.0.2`
- `@typescript/typescript-darwin-arm64 7.0.2`
- `@typescript/typescript-darwin-x64 7.0.2`
- `@typescript/typescript-freebsd-arm64 7.0.2`
- `@typescript/typescript-freebsd-x64 7.0.2`
- `@typescript/typescript-linux-arm 7.0.2`
- `@typescript/typescript-linux-arm64 7.0.2`
- `@typescript/typescript-linux-loong64 7.0.2`
- `@typescript/typescript-linux-mips64el 7.0.2`
- `@typescript/typescript-linux-ppc64 7.0.2`
- `@typescript/typescript-linux-riscv64 7.0.2`
- `@typescript/typescript-linux-s390x 7.0.2`
- `@typescript/typescript-linux-x64 7.0.2`
- `@typescript/typescript-netbsd-arm64 7.0.2`
- `@typescript/typescript-netbsd-x64 7.0.2`
- `@typescript/typescript-openbsd-arm64 7.0.2`
- `@typescript/typescript-openbsd-x64 7.0.2`
- `@typescript/typescript-sunos-x64 7.0.2`
- `@typescript/typescript-win32-arm64 7.0.2`
- `@typescript/typescript-win32-x64 7.0.2`
- `baseline-browser-mapping 2.11.39`
- `detect-libc 2.1.2`
- `expect-type 1.4.0`
- `playwright-core 1.58.2`
- `sharp 0.35.5`
- `typescript 7.0.2`

### Apache-2.0 AND LGPL-3.0-or-later

- `@img/sharp-win32-arm64 0.35.5`
- `@img/sharp-win32-ia32 0.35.5`
- `@img/sharp-win32-x64 0.35.5`

### Apache-2.0 AND LGPL-3.0-or-later AND MIT

- `@img/sharp-wasm32 0.35.5`

### BSD-2-Clause

- `json-schema-typed 8.0.2`

### BSD-3-Clause

- `fast-uri 3.1.9`
- `qs 6.17.1`
- `source-map-js 1.2.4`

### BlueOak-1.0.0

- `graceful-fs 4.2.12`

### CC-BY-4.0

- `caniuse-lite 1.0.30001828`

### ISC

- `inherits 2.0.4`
- `isexe 2.0.0`
- `lucide-react 1.80.0`
- `once 1.4.0`
- `picocolors 1.1.1`
- `semver 7.8.6`
- `setprototypeof 1.2.0`
- `which 2.0.2`
- `wrappy 1.0.2`
- `zod-to-json-schema 3.25.2`

### LGPL-3.0-or-later

- `@img/sharp-libvips-darwin-arm64 1.3.4`
- `@img/sharp-libvips-darwin-x64 1.3.4`
- `@img/sharp-libvips-linux-arm 1.3.4`
- `@img/sharp-libvips-linux-arm64 1.3.4`
- `@img/sharp-libvips-linux-ppc64 1.3.4`
- `@img/sharp-libvips-linux-riscv64 1.3.4`
- `@img/sharp-libvips-linux-s390x 1.3.4`
- `@img/sharp-libvips-linux-x64 1.3.4`
- `@img/sharp-libvips-linuxmusl-arm64 1.3.4`
- `@img/sharp-libvips-linuxmusl-x64 1.3.4`

### MIT

- `@alloc/quick-lru 5.3.0`
- `@emnapi/core 1.11.3`
- `@emnapi/core 2.0.0-beta.2`
- `@emnapi/runtime 1.11.3`
- `@emnapi/runtime 2.0.0-beta.2`
- `@emnapi/wasi-threads 1.2.3`
- `@emnapi/wasi-threads 2.2.0`
- `@hono/node-server 2.1.11`
- `@img/colour 1.1.0`
- `@jridgewell/gen-mapping 0.3.13`
- `@jridgewell/remapping 2.3.5`
- `@jridgewell/resolve-uri 3.1.3`
- `@jridgewell/sourcemap-codec 1.6.0`
- `@jridgewell/trace-mapping 0.3.31`
- `@modelcontextprotocol/sdk 1.32.2`
- `@napi-rs/wasm-runtime 1.2.2`
- `@napi-rs/wasm-runtime 1.2.6`
- `@next/env 16.4.6`
- `@next/swc-darwin-arm64 16.4.6`
- `@next/swc-darwin-x64 16.4.6`
- `@next/swc-linux-arm64-gnu 16.4.6`
- `@next/swc-linux-arm64-musl 16.4.6`
- `@next/swc-linux-x64-gnu 16.4.6`
- `@next/swc-linux-x64-musl 16.4.6`
- `@next/swc-win32-arm64-msvc 16.4.6`
- `@next/swc-win32-x64-msvc 16.4.6`
- `@oxc-project/types 0.156.0`
- `@rolldown/binding-android-arm-eabi 1.2.19`
- `@rolldown/binding-android-arm64 1.2.19`
- `@rolldown/binding-darwin-arm64 1.2.19`
- `@rolldown/binding-darwin-x64 1.2.19`
- `@rolldown/binding-freebsd-x64 1.2.19`
- `@rolldown/binding-linux-arm-gnueabihf 1.2.19`
- `@rolldown/binding-linux-arm64-gnu 1.2.19`
- `@rolldown/binding-linux-arm64-musl 1.2.19`
- `@rolldown/binding-linux-ppc64-gnu 1.2.19`
- `@rolldown/binding-linux-s390x-gnu 1.2.19`
- `@rolldown/binding-linux-x64-gnu 1.2.19`
- `@rolldown/binding-linux-x64-musl 1.2.19`
- `@rolldown/binding-openharmony-arm64 1.2.19`
- `@rolldown/binding-wasm32-wasi 1.2.19`
- `@rolldown/binding-win32-arm64-msvc 1.2.19`
- `@rolldown/binding-win32-x64-msvc 1.2.19`
- `@rolldown/pluginutils 1.1.1`
- `@tailwindcss/node 4.3.5`
- `@tailwindcss/oxide 4.3.5`
- `@tailwindcss/oxide-android-arm64 4.3.5`
- `@tailwindcss/oxide-darwin-arm64 4.3.5`
- `@tailwindcss/oxide-darwin-x64 4.3.5`
- `@tailwindcss/oxide-freebsd-x64 4.3.5`
- `@tailwindcss/oxide-linux-arm-gnueabihf 4.3.5`
- `@tailwindcss/oxide-linux-arm64-gnu 4.3.5`
- `@tailwindcss/oxide-linux-arm64-musl 4.3.5`
- `@tailwindcss/oxide-linux-x64-gnu 4.3.5`
- `@tailwindcss/oxide-linux-x64-musl 4.3.5`
- `@tailwindcss/oxide-wasm32-wasi 4.3.5`
- `@tailwindcss/oxide-win32-arm64-msvc 4.3.5`
- `@tailwindcss/oxide-win32-x64-msvc 4.3.5`
- `@tailwindcss/postcss 4.3.5`
- `@tybys/wasm-util 0.10.3`
- `@tybys/wasm-util 0.10.5`
- `@types/chai 5.2.3`
- `@types/deep-eql 4.0.2`
- `@types/estree 1.0.11`
- `@types/node 26.6.10`
- `@types/react 19.3.3`
- `@types/react-dom 19.3.0`
- `@vitest/mocker 5.1.2`
- `@vitest/spy 5.1.2`
- `accepts 2.0.0`
- `ajv 8.20.0`
- `ajv-formats 3.0.1`
- `assertion-error 2.0.1`
- `body-parser 2.4.0`
- `bytes 3.1.2`
- `call-bind-apply-helpers 1.0.2`
- `call-bound 1.0.4`
- `chai 6.3.0`
- `client-only 0.0.1`
- `content-disposition 2.0.1`
- `content-type 1.0.5`
- `content-type 2.1.0`
- `cookie 0.7.2`
- `cookie-signature 1.2.2`
- `cors 2.8.6`
- `cross-spawn 7.0.6`
- `csstype 3.2.4`
- `debug 4.4.3`
- `depd 2.0.0`
- `dunder-proto 1.0.1`
- `ee-first 1.1.1`
- `encodeurl 2.0.3`
- `enhanced-resolve 5.27.0`
- `es-define-property 1.0.1`
- `es-errors 1.3.0`
- `es-module-lexer 2.3.2`
- `es-object-atoms 1.1.2`
- `escape-html 1.0.3`
- `estree-walker 3.0.3`
- `etag 1.8.1`
- `eventsource 3.0.7`
- `eventsource-parser 3.1.1`
- `express 5.3.0`
- `express-rate-limit 8.7.5`
- `fast-deep-equal 3.1.3`
- `fdir 6.5.0`
- `finalhandler 2.1.1`
- `forwarded 0.2.0`
- `framer-motion 14.14.0`
- `fresh 2.0.0`
- `fsevents 2.3.3`
- `function-bind 1.1.2`
- `get-intrinsic 1.3.0`
- `get-proto 1.0.1`
- `gopd 1.2.0`
- `has-symbols 1.1.0`
- `hasown 2.0.4`
- `hono 4.13.22`
- `http-errors 2.0.1`
- `iconv-lite 0.7.3`
- `ip-address 10.7.6`
- `ipaddr.js 1.9.1`
- `is-promise 4.0.0`
- `jiti 2.7.0`
- `jose 6.2.18`
- `json-schema-traverse 1.0.0`
- `magic-string 1.4.5`
- `math-intrinsics 1.1.0`
- `media-typer 1.1.1`
- `merge-descriptors 2.0.0`
- `mime-db 1.54.0`
- `mime-types 3.0.2`
- `motion-dom 14.14.0`
- `motion-utils 14.7.0`
- `ms 2.1.3`
- `nanoid 3.3.20`
- `negotiator 1.1.0`
- `next 16.4.6`
- `object-assign 4.1.1`
- `object-inspect 1.14.0`
- `obug 3.0.0`
- `on-finished 2.4.2`
- `parseurl 1.3.3`
- `path-key 3.1.1`
- `path-to-regexp 8.4.2`
- `picomatch 4.0.7`
- `pkce-challenge 5.0.2`
- `postcss 8.5.23`
- `postcss 8.5.33`
- `proxy-addr 2.0.8`
- `range-parser 1.3.0`
- `raw-body 3.0.2`
- `react 19.3.1`
- `react-dom 19.3.1`
- `require-from-string 2.0.2`
- `rolldown 1.2.19`
- `router 2.3.0`
- `safer-buffer 2.1.2`
- `scheduler 0.28.0`
- `send 1.2.1`
- `serve-static 2.2.1`
- `server-only 0.0.1`
- `shebang-command 2.0.0`
- `shebang-regex 3.0.0`
- `side-channel 1.1.1`
- `side-channel-list 1.0.1`
- `side-channel-map 1.0.1`
- `side-channel-weakmap 1.0.2`
- `statuses 2.0.2`
- `std-env 4.3.0`
- `styled-jsx 5.1.6`
- `tailwindcss 4.3.5`
- `tapable 2.3.4`
- `tinybench 6.2.5`
- `tinyexec 1.4.0`
- `tinyglobby 0.2.17`
- `toidentifier 1.0.1`
- `type-is 2.1.0`
- `undici-types 8.9.0`
- `unpipe 1.0.0`
- `vary 1.1.2`
- `vite 8.3.8`
- `vitest 5.1.2`
- `why-is-node-running 3.2.1`
- `zod 4.6.7`

### MPL-2.0

- `lightningcss 1.33.0`
- `lightningcss-android-arm64 1.33.0`
- `lightningcss-darwin-arm64 1.33.0`
- `lightningcss-darwin-x64 1.33.0`
- `lightningcss-freebsd-x64 1.33.0`
- `lightningcss-linux-arm-gnueabihf 1.33.0`
- `lightningcss-linux-arm64-gnu 1.33.0`
- `lightningcss-linux-arm64-musl 1.33.0`
- `lightningcss-linux-x64-gnu 1.33.0`
- `lightningcss-linux-x64-musl 1.33.0`
- `lightningcss-win32-arm64-msvc 1.33.0`
- `lightningcss-win32-x64-msvc 1.33.0`
