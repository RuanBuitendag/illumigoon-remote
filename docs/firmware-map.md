# What the firmware can do, and where the app puts it

LIFE-2094. Read from the firmware repo (`docs/`, `include/lighting/registry/catalog_rom.h`, the message registry) and
from the current app (`illumigoon-one-app`, `docs/one-app-design.md`, the shipped patches). The goal from Ruan: the app
lets us use the full power of the firmware, in the easiest way possible.

## 1. What the firmware offers

### A look is a patch

Every look is a patch document. A patch is a small graph:

| Part | Limit | What it is |
| -- | -- | -- |
| Layers | 8 | Each layer draws one shape on the strip and mixes it into the layers below |
| Emitter | 1 per layer, 7 kinds | What the layer draws: Line, Block, Wave, Perlin (noise), Spawner (shots), Particles, Bodies (balls with physics) |
| Warps | 8 per layer, 17 kinds | Bend the shape or its colour: Translate, Mirror, Tile, Scale, Ripple, Pinch, Wipe, Window, Dissolve, Comb, Hue, Saturation, Invert, Posterize, Duotone, Blur, Fade |
| Colour stage | 1 per layer | Palette Offset, Palette Span, Index Shift: which part of the palette the shape takes |
| Palette | 32 colours per layer | Hue shift, Saturation, Value (Saturation and Value stay at 2.0, see the house rule) |
| Blend | per layer, 6 kinds | Add, Over, Screen, Multiply, Erase, Mask |
| Opacity | per layer | 0 to 1, the house way to dim a layer |
| Master | 1 | Opacity, Speed (0 to 4 times), up to 8 warps on the whole mix |
| Modulators | 16, 10 kinds | LFO, Envelope, Audio Band, Periodic, Threshold, Macro, Math, Delay, Tempo, Beat |
| Matrix | 32 rows | A row says "this modulator moves that parameter, by this much". Modulators can move other modulators |
| Surface | 16 controls | The controls the author hands a person: slider, stepper, toggle, select, one colour, a palette |

Every number on every node can be moved by a modulator. Every number, switch, choice, palette and single colour can be
handed to a person as a surface control. The light does the translating: the app writes `{"speed": 70}` and the light
maps it onto the parameter behind it.

Two controls exist on every patch with no authoring: master Speed (`G.speed`) and master Opacity (`G.opacity`).

### What the shipped looks hand a person

The 13 gallery looks all start with **Speed** and **Colour** (Colour shifts the palette hue), then 4 controls of their
own: Iris has Breathe, Blade Edge, Halo, Aperture; Newton's Cradle has Balls, Ball Size, Elasticity, Kick Vary. Every
control is a slider. No shipped look hands over a palette, a toggle or a select yet, although the firmware supports them.

The library ships 56 palettes in 8 groups: Aurora, Black and white, Dark gaps, Fire, Neon, Ocean, Sunset, White hot.
It also ships 8 fragments (one saved layer each, for example Fireflies, Comet, Sparkler) and about 50 patches in four
groups (Gallery, Showcase, Ports, Examples).

Every gallery look is between 4.5 and 4.7 KB. The light saves a look only up to 3800 bytes, so after a power cut a
light with a gallery look falls back to the factory default until the app sends the look again. The app is the library
that puts looks back.

### Sound

Each light has its own microphone. A patch hears it through Audio Band (a frequency band with sensitivity, threshold,
squelch, smoothing), Tempo (tempo in BPM) and Beat (a pulse on every beat, every 2nd, every bar). The app can subscribe
to a live stream of what one light hears (`audio_stream_req`, about 10 frames a second, with the band graph when the
patch has an Audio Band). The beat tracker locks to real music, trap included.

### Around the look

| Feature | Message | Today in the app |
| -- | -- | -- |
| Power, level | `device_set_power`, `light_set_brightness` | Yes |
| A whole state in one write (look, positions, level, power) | `light_set_state` with `values` | Scenes |
| Move one control | `light_apply_params` | Look controls |
| Edit one node of the running patch live | `light_patch_edit` | Edit page |
| How the next look arrives: 7 kinds, a length | `light_set_transition` | Room settings |
| Too big to fit: the light refuses | `light_refused` | Partly |
| Room sync: lights share one clock, a chase runs around the room | `device_config` `room_slot`, `room_count` | No |
| Which LEDs are on | `light_set_range`, `led_physical` | No |
| Frame rate | `light_set_fps` | No |
| Find a light: it shows a colour for a few seconds | `light_identify`, `device_blink` | Hold a light row |
| Check the Wi-Fi: the strip shows signal strength | `light_check_wifi` | No |
| Lock a room, a nightly lock window | `device_lock`, `device_lock_schedule` | Yes |
| Rename, reboot, factory reset | `device_rename`, `device_reboot`, `device_reset` | Yes |
| Firmware: version, check, channel, update by itself, roll back | `ota_check`, `ota_tag`, `ota_auto`, `ota_rollback`, `ota_slots_req` | Partly |
| Add a light: from the room's master, or from its own access point | `provision_req`, `provision_self` | Yes |
| Health: crash report, free memory, mesh clock locked | `device_crash_log_get`, heartbeat | No |
| Time and time zone | `time_set`, `tz` | Automatic |

## 2. What this means for the app

The app has three depths on one look. Each depth is one step further than the last, and none hides the one above it.

| Depth | What a person does | How often | Firmware behind it |
| -- | -- | -- | -- |
| Play | Turn the room on, play a key, pick a palette | Every day | Scenes, `light_set_state`, power |
| Tune | Move the look's own controls, Speed, Colour, change single colours | Often | Surface controls, `G.speed`, palette entries |
| Build | Add a layer, change what it draws, bend it, make it move with sound or time, hand a new control to Tune | Sometimes | `light_patch_edit`: layers, warps, modulators, matrix, surface |

Rules that follow:

1. **Build is a page of the app, the same on the phone and the laptop.** It is the old patch editor, rebuilt. One app,
   all features on all devices.
2. **Build shows the graph as a stack of layers**, top to bottom like the strip's mix. A layer reads as one line:
   what it draws, how it is bent, its colours. Tap a layer to open it.
3. **Modulation is a property of a number, not a separate screen.** On any number in Build, "Move it" picks a source:
   Time (LFO), Sound (Audio Band), Beat, Hit (Envelope), Random. That writes one modulator and one matrix row. The
   32-row matrix never appears as a table on a phone.
4. **Hand it to Tune from where it is.** Holding any number, switch or palette in Build offers "Show in Tune". That
   writes one surface control. Build is how Tune grows.
5. **Speed is free on every look.** Tune always shows the look's own Speed control if it has one, otherwise `G.speed`.
6. **Colour follows the three steps** of the house rule: the current palette closed; a tap opens other palettes and
   Change colours; a single colour opens the picker. The gallery's Colour slider (hue shift) sits beside it.
7. **Sound is visible where it is used.** A look that hears sound shows the light's live level next to its Sound
   controls, so Sensitivity is set by eye, not by guess.
8. **The room's lights are an ordered row.** The order is the room sync position, so dragging a light changes where a
   chase passes it. One switch turns room sync on.
9. **Light setup holds the rare things**: LED range and count, frame rate, Wi-Fi check, firmware channel and roll back,
   health. Health shows only when something needs action.
10. **The light's own limits show before a write fails.** Build shows the size against the 3800-byte save limit and
    the counts against 8 layers, 16 modulators, 32 rows, 16 controls.

## 3. The pages

| Page | Holds |
| -- | -- |
| Room | Power, the room's keys (scenes), the look playing, Tune (Speed, Colour, palette, the look's controls), sound level when the look hears sound |
| Looks | The library: Gallery, Mine, fragments, palettes. Tap plays, hold tries. Edit opens Build |
| Build | The layer stack, Master, modulators as "Move it", size and limits, Save, Show in Tune |
| Lights | Each light in room order: on or silent, its strip, find it, update. Setup per light: range, frame rate, Wi-Fi check, firmware, health, rename, restart |

The three directions in Storybook get a fourth story each, Build, and the fake house gets the real gallery looks,
their real controls and the real palette groups.
