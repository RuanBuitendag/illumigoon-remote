# UX concept: the target is a scope (LIFE-2101)

The app is one screen. The top row says what the controls change: the House, one room, or one light of a
room. The live strips of that target stay in view. Three panels under them hold everything a person does
with a target: **Looks** (what plays), **Tune** (how it plays) and **Day** (when it plays). The rare jobs sit
behind one key. The deep editor of a look is the only second screen.

Storybook: `Pages/Concept` (`src/pages/concept`). Every state named below has a story.

## Why the old screens failed

Each rejected UI listed all features at once: a room page with 15 stacked sections, and the patch data as
forms inside forms. The cause is the screen map. A page per object (house, room, light, look) repeats the
same controls on every page and makes each daily task a trip. This concept has no pages for objects. It has
one target and three questions about it.

## Ranked tasks

| Rank | How often | Task |
| -- | -- | -- |
| 1 | Many times a day | Turn a room on or off |
| 2 | Many times a day | Change the look of a room |
| 3 | Many times a day | Turn the whole house off |
| 4 | Many times a day | See which lights are on |
| 5 | Daily | Play a saved scene |
| 6 | Daily | Change the colours of a look |
| 7 | Daily | Set how strongly a look hears sound |
| 8 | Weekly | Tune the main controls of a look, save the result |
| 9 | Weekly | Start an off timer |
| 10 | Weekly | Change one light apart from its room |
| 11 | Weekly | Level (brightness). It lives with the room, never on the House |
| 12 | Monthly | Build or deeply edit a look |
| 13 | Rare | Schedules, lock, transition, names, order, software, a new light, look files |

## Patterns taken from research, and why

| Source | Pattern taken | Why |
| -- | -- | -- |
| Apple Home (iOS 16), against complaints about the Philips Hue app | All rooms on the first screen. The power symbol of a row acts at once, the rest of the row opens the room. | Hue needs a room page for each action. A person reads the state and acts in the same place. |
| Ableton Note, Koala Sampler | One screen that plays first. The edit tools come to the thing that plays. | A person who wants a different look does not want to go to a library. |
| Vital, Serum, Bitwig | A setting that moves shows its motion on its own control: a band for how far, a live dot for where it is now. | The old forms kept "what moves" in a list far from the setting. Nobody can read a link in a list. |
| Rauno Freiberg, "Invisible Details of Interaction Design" | Frequent actions get the shortest gesture and no animation in the way. Things keep their place. | The target row, the title and the dock never move. Only the panel changes. |
| Teenage Engineering OP-1, Things 3 | A few fixed modes with one job each. Detail shows only when asked for. | Three panels with fixed names replace 15 sections. Rare things stay closed until opened. |

## Input from the Fable consult

Taken: launch is already a target with a way to change it (no separate room page); rare jobs behind one key;
the strip is a control (tap a strip to narrow the target, hold it to flash the real light); a setting opens
its own motion tray; the build screen shows each layer as a strip.

Not taken:

- Sideways drag on a strip to change the look. A person cannot discover it, and it fights the scroll.
- Drag on the strip as a ruler for position settings. It works for two settings of 40.
- A motion dot on the controls in Tune. Tune is for the few main controls. Motion belongs to Build.

## Screen map

```text
Launch (opens where it closed; first launch: House, Looks)
│
├─ Target row   House · Lounge · Bedroom · Studio            ··· Setup
├─ Title        what plays, or "2 of 3 on"                   power
├─ Stage        House: one strip per room, each with power
│               Room: one strip per light, level, colours bar
│
├─ Looks        scenes · 6 looks · All looks (find, groups, manage)
├─ Tune         hears · presets · controls · Layers ─────────► Build (second screen)
├─ Day          today ribbon · off in · lock · times · Add a time
│
├─ Scenes sheet   keep what plays, rename, set to now, delete
├─ Setup sheet    updates, rooms, lights, names, order, transition, switches
└─ Add a light    search, flash, name, room, or an address
```

Build: `Mix` strip and one strip per layer. Select a strip, and its nodes show under it:
`Layer · source · warps · + Warp · Blend · Colour`. Select `Mix` for the whole look, the movers and the
controls of Tune. The bottom bar holds `Done · + Layer · Roll · Save`.

## Gestures

**Tap acts, hold tries. The rule is kept.** It is the only gesture rule, and it now means the same thing on
every key that plays something.

| Gesture | Where | Result |
| -- | -- | -- |
| Tap | A look, a scene, a preset, a palette | It plays on the target. A message with Undo shows for ten seconds. |
| Hold | A look, a scene | It plays while the finger is down. Release puts the old look back. |
| Tap | A room strip on the House | The target becomes that room. |
| Tap | A light strip in a room | The target becomes that light. A second tap goes back to the room. |
| Hold | A light strip | The real light flashes, to find it. |
| Tap | A power symbol | Power changes at once. No confirm step. |
| Drag | A line | The value changes live on the lights. |
| Tap | The dot at the end of a setting in Build | The motion tray of that setting opens. |

No swipe, no double tap, no drag to order. Order uses `Earlier` and `Later` keys. Drag order on a phone
fights the scroll, and order changes about once a year.

## Wireframes

House, the first launch:

```text
 House  Lounge  Bedroom  Studio          ···
 2 of 3 on                                ⏻

 Lounge   Liquid Blobs                    ⏻
 ▓▓▓▓▓▓▒▒▒▒░░░░▒▒▒▓▓▓▓▓▓▓▒▒▒░░
 Front Left  Front Right  Back Left  Back Right

 Bedroom  Twinkle                         ⏻
 ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
 Bed

 Studio   Bass Bloom ♪                    ⏻
 ▓▓▓▒▒▒▓▓▓▓▓▓▒▒▒▓▓▓▓▒▒▒▒▓▓▓▓▓
 Desk  Shelf

 (Evening) (All off) (Scenes)
 [Liquid Blobs]  [Twinkle]
 [Bass Bloom]    [Magma Vein]

 Looks          Tune           Day
```

A room, with the Looks panel:

```text
 House  Lounge  Bedroom  Studio          ···
 Liquid Blobs                             ⏻

 Front Left   ▓▓▓▒▒▒░░▒▒▓▓▓▓▒▒░
 Front Right  ▓▓▓▒▒▒░░▒▒▓▓▓▓▒▒░
 Back Left    ▓▓▓▒▒▒░░▒▒▓▓▓▓▒▒░
 Back Right   ▓▓▓▒▒▒░░▒▒▓▓▓▓▒▒░
 ───────────────┼──────────         70%
 ████████ the colours ████████

 (Storm) (Fire) (Scenes)
 [Liquid Blobs]  [Twinkle]
 [Magma Vein]    [Iris]
 [Ink Drop]      [Crawling Lightning]
 (All 12 looks)

 Looks          Tune           Day
```

Build, with one layer selected and the motion tray of one setting open:

```text
 Bass Bloom
 Mix      ▓▓▒▒▓▓▓▒▒░░▒▓▓▓▒▒▓▓
 1 Noise  ▓▓▒▒▓▓▓▒▒░░▒▓▓▓▒▒▓▓      ← selected
 2 Line   ░░░░▓░░░░░░▓░░░░░░░

 (Layer) (Noise) (Evolve) (+ Warp) (Blend) (Colour)

 Scale                          2.0 cyc
 ────────┼════════──────────────    ●
   Moves with  (Time) (Bass) (Beat) (Pulse) …
   How far   ─────┼──────
   Remove

 Done      + Layer      Roll      Save
```

## How each feature is reached

A tap count starts at launch on the House with the Looks panel. A drag or a typed name counts as one. "+1"
means one more tap when the app opened on a different panel. The app opens where it closed, so the count for
a room task is one less when the app closed on that room.

### Home and rooms

| Feature | Where | Taps |
| -- | -- | -- |
| Rooms with live strip, look name, sound mark, which lights are on | The House stage. Light names are bright when on, faint when off. | 0 |
| Whole house power | The power symbol beside the title | 1 |
| House scenes: play, hold to try | Scene keys on top of Looks | 1 |
| Order rooms | Setup, the room, `Earlier` or `Later` | 3 |
| App and light software notices | A mark on the `···` key, only when one exists. Setup starts with the notice and its key. | 0 to see, 2 to act |
| Undo for ten seconds after a look, a scene or an edit | The message at the bottom | 1 |

### Room

| Feature | Where | Taps |
| -- | -- | -- |
| Which lights: all, or one | Tap a light strip in the room | 2 |
| Power | The power symbol of the room on the House | 1 |
| Level | The line under the light strips | 2 |
| Power of one light | Tap its strip, then the power symbol | 3 |
| Find a light | Hold its strip | 2 |
| Look controls of every type | Tune: lines, steppers, choices, switches, a colour line | 3 |
| Colours: change | The colours bar in the room, then a palette. `Change colours` goes on to single colours. | 3 |
| Colours: keep as a set | Single colours, `Keep as a palette` | 5 |
| Save the tuned look as a new look | Tune, `Save as a look`. The key shows only after a change. | 4 |
| Recent looks | The six look keys: what plays, then the last looks of the room, then the rest | 2 |
| Room scenes: play, hold to try | Scene keys in the room | 2 |
| Room scenes: save, rename, set to now, delete | The `Scenes` key opens the sheet | 3 to 4 |
| Transition style and length | Setup, the room | 3 |
| Off timer: 15, 30, 60, 120 minutes | Day, `Off in`. On the House it starts for every room. | 2 |
| Schedules: on, off, on between, days, scene, pause, remove | Day. `Add a time` opens the form in place. Each time has `Pause` and `Remove`. | 2 to see, 3 to pause, 5 to add |
| Lock: for how long, every night, unlock, take back | Day, `Add a time`, `Lock`. A locked room says "Locked until" under its title and has `Take back` in Day. | 4 |
| Names, order, move a light to a room, new room | Setup: tap a room or a light | 3 to 4 |
| Light software: versions, update, update by itself | Setup: the notice on top updates all lights. Each light shows its version. One switch for updates at night. | 2 |
| Which light leads room sync | Setup: the first light of a room leads. `Earlier` moves a light up. | 4 |
| Sound level of looks that hear sound | Tune, `Hears`: a live scope and one line | 3 |

### Looks

| Feature | Where | Taps |
| -- | -- | -- |
| Mine, gallery groups, Examples | `All N looks` opens the groups in place, with a find field | 2 |
| Presets under a look | Tune, the preset keys of the look that plays | 3 |
| "Plays on X only" | A note on the look key, such as "Not on Back Left" | 0 |
| Which lights a look goes to | The target. A look goes to what the top row says. | 0 |
| Tap plays, hold tries | Every look key | 2 |
| Delete, copy, send as a file | All looks, `Manage`, the look | 4 |
| Add from a file, get published looks | All looks, `Manage` | 3 |

### Edit (Build)

Build opens from Tune with `Layers`: 3 taps from launch. The counts below start in Build.

| Feature | Where | Taps |
| -- | -- | -- |
| Live strip that stays | The `Mix` strip and the layer strips stay on top | 0 |
| Layers: add | `+ Layer` in the bottom bar, then what it draws | 2 |
| Layers: mute, solo, order, duplicate, copy, remove | Tap the layer, node `Layer` | 2 |
| Layers: paste | `+ Layer`, `Paste the copied layer` | 2 |
| Layers: blend, opacity | Tap the layer, node `Blend` | 3 |
| Source of a layer and its settings | Tap the layer. The source node opens first. | 1 |
| Warps: add, remove, order, settings | `+ Warp`, or tap the warp node | 2 to 3 |
| Master: opacity, speed, colour shift, reshuffle | `Mix`, `Whole look` | 1 |
| Colour of a layer: palette, offset, span | Tap the layer, node `Colour` | 2 |
| Palette library, save a palette | Node `Colour`, the colours bar | 3 to 5 |
| Movers: kind, rate, shape, depth; macros | `Mix`, `Movers` | 2 |
| "Move with" from any number | The dot at the end of a setting opens its tray: pick a mover, set how far | 2 |
| Links as a list | `Mix`, `Movers`: each mover lists what it moves | 2 |
| Controls of Tune: show, rename, range, order, hide | `Mix`, `Controls` | 2 |
| Parts (fragments): save a layer | Node `Layer`, `Keep as a part` | 3 |
| Parts: pull one in | `+ Layer`, the kept part | 2 |
| Randomise: roll, keep parts, history, back | `Roll` in the bottom bar | 2 |
| Save: name, notes, size against 3.8 KB, save as preset | `Save` in the bottom bar | 2 |
| Light too old to edit | Build shows one message with `Update now` and `Back` | 0 |

### Lights

| Feature | Where | Taps |
| -- | -- | -- |
| Add a light: search, flash, name, room, or by address | Setup, `Add a light` | 2 to start |
| Find no lights: search again | The same sheet says so and has `Search again` | 3 |
| Room sync: order and switch | Setup: order of the lights, and the switch "Lights of a room play in step" | 2 to 4 |

## Daily tasks from launch

| Task | Taps |
| -- | -- |
| Turn a room on or off | 1 |
| Turn the whole house off | 1 |
| See which lights are on | 0 |
| Play a house scene | 1 |
| Change the look of a room | 2 (the room, the look). 1 when the app closed on that room. |
| Change the look of every room | 1 (a look key on the House) |
| Level of a room | 2 |
| Start an off timer | 2 |

Colours of a room take 3 taps (the room, the colours bar, a palette). The sound level takes 3 (the room,
Tune, the line).

## What changed in the design system

New parts: `LineSlider`, `Scope`, `Dock`, `DayRibbon`. New composites: `TargetBar`, `StripRow`, `LookKey`,
`SceneChip`, `PaletteBar`, `MotionSlider`, `MoverChip`, `EventRow`, `Toast`, `SizeMeter`. Changed parts, which
the old pages also get: `PowerButton` is a thin line symbol, `LedStrip` has four sizes and a glow, `Slider`
is a thin line with its name and value above it.

The rejected pages (`src/pages/deck`, `src/pages/directions`, `src/pages/house`) are still in the folder.
Nothing is committed, so a delete cannot be undone. Delete them when the concept is accepted.

## Not checked

- No real light. All data comes from the mock house in `src/domain`.
- The laptop width. The audit used 390×844 only.
- Hold gestures and motion with a finger. The audit used a hidden browser pane, which does not run
  animations.
