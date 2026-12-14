# Illumigoon app (rebuild)

The app that controls the Illumigoon LED lights of a house. It runs as a laptop app (Electron), as an iPhone app (Capacitor, app id `com.ruanbuitendag.illumigoon`) and in a browser on fake lights. The firmware of the lights is not in this repository and does not change here. The old app is a reference only.

The project follows the Linear document "Agent rules: project standards". This file holds only what is specific to this project.

## Layers

| Folder | Holds | May import |
| --- | --- | --- |
| `src/pages/<page>` | One page and its own `components` folder | composites, design-system, domain |
| `src/composites` | Shared assemblies of primitives. Props in, callbacks out | design-system |
| `src/design-system` | Tokens, fonts, primitives. Knows nothing about Illumigoon | libraries |
| `src/domain` | The lights, the API calls, the view of the house. No look | packages, libraries |
| `packages/api` | The one tRPC router, the fleet, the library, the adapters (Node, iPhone, fake) | `packages/schemas`, `packages/engine` |
| `packages/schemas` | Every Zod schema, and the types from them | zod |
| `packages/engine` | The look engine of the firmware as WebAssembly (generated) | nothing |

A layer has one door, its `index.ts`. A page never imports another page. `.dependency-cruiser.cjs` enforces each line.

### Project-wide exceptions

- `src/pages` is a fourth interface folder beside the three layers of the standards. Ruan asked for it: "for the design system lets do a design system folder, composites for shared stuff then per page stuff for page specific components".
- The domain has a second door, `src/domain/in-page.ts`, for the API that runs in the page (fake lights and the iPhone). The laptop page must not load the router, so the app loads this door with a dynamic import. Only a story, a test and the `story-support.tsx` of a page may import it directly.
- `story-support.tsx` in a page's `components` folder is story code. It needs no story of its own, and app code must not import it.

## Data

- Zod schemas are built only in `packages/schemas`. Types come from `z.infer`. The frontend writes no type for light data by hand.
- All data goes through TanStack Query. The live stream writes into the same cache. Query keys come from one factory in `src/domain`.
- What the household saves (looks, palettes, scenes, presets, fragments, settings, a backup of each light's schedule) lives in the cloud store, the Worker `illumigoon-cloud` (repo `RuanBuitendag/illumigoon-cloud`, LIFE-2107). `packages/api/src/cloud-store.ts` wraps the store of the device, which keeps a copy for a start with no internet. The laptop reads the key from `ILLUMIGOON_CLOUD_KEY` or `~/.illumigoon/cloud-key.json`; the phone build reads `VITE_CLOUD_KEY` from `.env.local` (not committed). The key ends up in the public phone bundle; Ruan accepted that on 13 December 2026 ("dont care as long as it works"). To change the key: `npx wrangler secret put API_KEY` in `illumigoon-cloud`, then the laptop file, `.env.local` and a new phone release. With no key, a device keeps its things alone. Keys such as `identity` and `manifests/` stay on the device.
- One tRPC router. The laptop reaches it over HTTP (subscriptions over SSE). The iPhone and the fake house call it in the page with `localLink`. `packages/api/tests/contract.test.ts` runs every procedure both ways.

## Checks

`npm run lint` runs every check, reports every failure and ends with `lint passed` or the names of the failed checks. No check rewrites a file. `npm test` runs the unit tests and the story tests.

| Check | Tool | What it holds |
| --- | --- | --- |
| `lint:types` | tsc | Strict flags, also `exactOptionalPropertyTypes` and `noPropertyAccessFromIndexSignature` |
| `lint:type-coverage` | type-coverage | 100 %, strict |
| `lint:eslint` | ESLint | typescript-eslint strict and stylistic with types, react-hooks, jsx-a11y, sonarjs, unicorn, regexp, promise, TanStack Query. `eslint-plugin-security` on all of `packages/api/src`, `eslint-plugin-n` on the Node code |
| `lint:oxlint` | oxlint | Limits: cyclomatic 10, file 600 lines, function 150 lines, depth 4, parameters 4 |
| `lint:biome` | Biome lint | Cognitive complexity 15, hooks, no component made inside a function |
| `lint:layers` | dependency-cruiser | The layer table, the doors, no cycles, platform code only in adapters |
| `lint:unused` | knip | No unused file, export, type or dependency |
| `lint:copies` | jscpd | Threshold 0, 50 tokens, 5 lines |
| `lint:styles` | Stylelint | Every colour, size and space is a token |
| `lint:rules` | `scripts/lint/rules.mjs` | No look in the domain, a story for every component, pages stay apart, schemas in one place, no hand-written light types |
| `lint:spelling` | cspell | Code and docs. Project words are in `cspell.json` |
| `lint:docs` | markdownlint | `*.md` and `docs/` |
| `lint:secrets` | secretlint | No key or token in any file |
| `lint:size` | size-limit | The phone build: 240 kB of JavaScript, 12 kB of styles, 100 kB of engine (gzip) |
| `lint:stories` | Vitest in Chromium | Every story renders, passes its play test and passes the accessibility check |

Each check was proved with a deliberate violation on 13 December 2026 (see `docs/design-system/2026-12-13-lint-proof.md`).

### Rule choices for the whole project

Each has its reason as a comment in the config file.

- oxlint `jsx-a11y/prefer-tag-over-role` and Biome `useSemanticElements` are off: the design system draws its own controls with a role and a label.
- oxlint `max-lines` is off for `src/domain/catalog.ts`, and knip ignores that file: a script generates it from the firmware catalog. It is data.
- Biome `useLiteralKeys` is off: TypeScript demands the brackets. Biome `noThenProperty` and oxlint `unicorn/no-thenable` are off: `then` is a field of the schedule message of the firmware.
- ESLint leaves the complexity rules of sonarjs to oxlint and Biome, so one limit has one owner.
- `security/detect-non-literal-fs-filename` and `sonarjs/no-os-command-from-path` are off for the Node code: the store builds its paths from a folder the app owns, and the scripts start tools by name.

## Rules of the product

- Phone first, judged at 390 × 844. The laptop gets the same app, wider.
- Tap acts, hold tries.
- No orange or amber accent, no tinted cards, no divider lines, no hint that states the obvious. The power key is a thin line symbol. Palettes come in 3 steps.
- Brightness lives with the room.

## Real lights

- Every change goes through three steps in this order, and no step is skipped (Ruan, 14 December 2026: "it always goes test locally first with a mock light, then test with an actual real light then only can you push updates"):
  1. Test locally with fake lights (`npm run dev` or `npm run dev:laptop-fake`).
  2. Test on the real Lounge lights (the rules below apply).
  3. Only then publish a web update or push.
- A test never reaches a real light. `scripts/read-house.ts` reads the real house and sends no write.
- The real-light test uses the four lights of the Lounge (Ruan, 14 December 2026: "Always test with the lounge lights"). Go by MAC, never by name: `20E7C8BB1B90` Rear Right, `2805A56E6C44` Front Right, `2805A5700224` Front Left, `2805A56E9338` Rear Left. That message is his standing yes for test writes to these four. Save their state first and put it back after. Write to no other light.
- Read the state of the lights one after the other. Reads in parallel restarted two lights on 13 December 2026.
- The phone app gets this folder's build as a web update. Ruan asked for it on 13 December 2026: "publish the app lemme use it on my phone". Build with `VITE_APP_VERSION=web-N`, zip `dist` with Python `zipfile`, and publish `update.zip` and `latest.json` as release `web-N` of `RuanBuitendag/illumigoon-remote`, with the bare sha256 of the zip as notes. A failed release gets a new number. Nothing else is published from here: no TestFlight, no laptop installer.

## More

- How to run each shell: `docs/running.md`.
- User stories and their tests: `docs/user-stories/`.
- Design system decisions and audits: `docs/design-system/`.
- What the app must do: `docs/feature-map.md`. What the firmware offers: `docs/firmware-map.md`. Why the interface is as it is: `docs/ux-concept.md`.
