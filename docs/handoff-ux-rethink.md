# Handoff: rethink the Illumigoon app UX from the ground up

Paste everything below this line into a new Claude Code session started in `C:\Users\ruanb\illumigoon-rebuild`.

---

You are taking over the Illumigoon app rebuild (Linear LIFE-2085, this task LIFE-2101). Illumigoon is Ruan's own system of LED strip lights. Each light runs firmware that plays "looks". A look is a patch of up to 8 layers. Each layer has a source (line, block, wave, noise, shots, particles, balls), up to 8 warps, a blend, and colours from a palette. Up to 16 movers (time, sound bands, beat, hit, tempo and others) can move any setting through up to 32 links. The app plays looks on rooms or single lights, tunes them, saves them, and runs the house (scenes, schedules, locks, timers, software updates, adding lights).

Ruan has rejected every UI so far: the current app, three rough directions (Glow, Desk, Pocket) and the latest "Pages/House" prototype. His words: "they all have horrible UIs... make this clean but really think about how to make the UX super clean.... functionality could be presented very differently if it makes sense dont stick to existing stuff".

## Your job

Design the experience first, then build it. The feature list is fixed. The screens, flows, words and controls are all open. Nothing in the existing prototypes is a constraint. Assume each of them got the structure wrong, and find out why.

## Read first (in this order)

1. The Illumigoon project memory: `C:\Users\ruanb\.claude\projects\C--Users-ruanb-OneDrive-Desktop-Personal-smart-lighting-firmware\memory\MEMORY.md` and the files it links. It holds Ruan's design rules.
2. `docs/feature-map.md`: every feature the app must keep. This is the checklist, not a layout.
3. `src/domain/` (`full-house.ts`, `patch-edit.ts`, `patch-render.ts`, `catalog.ts`, `looks.ts`): the data and actions already exist as hooks. Reuse them. Change them only when a new flow needs different data.
4. `src/domain/catalog.ts` is generated from the firmware catalog (`smart-lighting-firmware/include/lighting/registry/catalog_rom.h`). It lists every real setting with its range.
5. Storybook (`npm run storybook`, port 6016): look at `Pages/House` and `Directions/*` to see what was rejected. Do not copy from them.

## Why the last attempts failed (my diagnosis, verify it)

- Every screen listed every feature at once. The Room screen had about 15 sections stacked in one scroll. Rare actions (schedules, lock, transition) had the same weight as the one thing people do 50 times a day (play a look, change brightness).
- The editor exposed the firmware model as forms: layer → source → settings → warps → movers → links. That is the data structure, not how a person thinks about light.
- Controls were generic rows, pills and sliders, so nothing felt like an instrument for light.
- The light itself (the live strip) was a small decoration at the top, not the thing you touch.

## Think hard about these before you draw anything

- Rank every task by how often it happens. Count it: "turn the lounge on", "change the look", "make it dimmer", "make it react to music" are daily. "Add a schedule", "rename a light", "update software" are monthly or rarer. The daily tasks get one tap from opening the app. The rare tasks may take three.
- What is the one object on each screen? Probably the light strip. Ask whether the strip can be the main control: drag along it, pinch it, tap a section to pick a layer.
- Does a "room page" need to exist, or can the home screen be the room page with a room switcher?
- Can editing be live and direct instead of a separate mode with tabs? For example: start from a playing look, tap "go deeper", and the controls of the look open in place, with layers as stacked strips you can solo by touch.
- Movers and links are the most powerful firmware feature and the hardest to explain. Find a gesture or visual for "this setting moves with the beat" that a person gets without reading. Show the motion on the control itself.
- Scenes, schedules, timers and locks are all "what plays when". Ask if one time-based view can hold all four.
- Progressive disclosure: a beginner sees looks and brightness. Depth appears only when asked for, and stays where it was opened.
- One fact in one place. No control that does not earn its place every week.

## Process

1. Research. Do a web search for current best-in-class interaction design for instruments, lighting and creative tools. Good places to start: Teenage Engineering apps and the OP-1 field, Ableton Note, Koala Sampler, Endlesss, Nanoleaf and Philips Hue (what to avoid as well as what to take), Apple Home, Things 3, Linear, Arc and Rauno Freiberg's interaction essays. Note the concrete patterns you take and why.
2. Consult Fable (the `fable` model through the Agent tool) on the interaction model once you have a draft. Give it the feature map and your ranked task list, not your answer, so its read is not anchored on yours.
3. Write the concept in `docs/ux-concept.md`: the ranked task list, the screen map, the main gestures, and how each feature in `docs/feature-map.md` is reached and in how many taps. Show 2 or 3 screen sketches as ASCII wireframes.
4. Build it in Storybook as a new page group (for example `Pages/Concept`). Keep the folder rules: `src/design-system` (knows nothing about Illumigoon), `src/composites` (props in, callbacks out, imports only the design system), `src/pages/<page>/components`, `src/domain` (no visual code). Add or replace design system parts as the concept needs. Delete parts that the new design does not use.
5. Audit it yourself at phone size (390×844) in the built-in browser. Use every daily task end to end. Take screenshots and fix what looks cluttered before you show Ruan.

## Rules that stay in force

- Nothing gets published or released. No `web-*` tag, no TestFlight, no `gh release create`, no update channel. Everything runs locally.
- No writes to any real light. If a real-light test is needed, ask first and use the Left light only.
- Commit nothing unless Ruan asks. No Claude or Anthropic attribution anywhere.
- No subagents for Illumigoon work, except the Fable consult above.
- Design choices are yours. Do not ask Ruan to pick between options. Show one strong design.
- Visual rules: no orange or amber accent, no tinted cards, no divider lines, no hint text that states the obvious, bright and vivid palettes, the power key is a thin line symbol, palettes come in 3 steps, palette saturation and value stay at 2.0, brightness lives with the room. The "Fresh Directions" 6a build was rejected.
- Gesture rule from earlier work: tap acts, hold tries (preview). Keep it or replace it with something better, and say which.
- Phone first. The laptop (Electron) shell gets the same app, wider.
- `npm run lint:types` must pass.
- Keep LIFE-2101 In Progress until Ruan reviews it. Do not mark LIFE-2088 Done.

## Done when

- `docs/ux-concept.md` exists with the ranked tasks, the screen map and the tap count for every feature in `docs/feature-map.md`.
- Every feature in the feature map is reachable in the Storybook concept.
- Each daily task takes one or two taps from launch.
- You checked it at 390×844 with screenshots and no console errors.
- A comment on LIFE-2101 says what changed in the interaction model, and why, in plain words.
