# Feature map: the current app against the rebuild prototype

LIFE-2096. The rebuild copies what the current app (`illumigoon-one-app`, branch `life-1885-one-app`) can do, never how
it looks. Source of the list: `docs/one-app-design.md` in that repo, sections 1 and 4.

"Directions" means the three rough prototypes of LIFE-2092 and LIFE-2094. "Full" means the full prototype of LIFE-2096.

## Home and rooms

| Feature in the current app | Directions | Full |
| -- | -- | -- |
| Rooms, each with live strip, look name, sound mark, which lights are on | One room only | Yes |
| Whole house power | No | Yes |
| House scenes: apply, hold to try | Keys on one room | Yes |
| Order rooms by drag | No | Yes, hold and drag |
| App and light software notices | No | Yes, only when one exists |
| Undo after a look, scene or edit, for ten seconds | No | Yes |

## Room

| Feature | Directions | Full |
| -- | -- | -- |
| Which lights: all, or one | No | Yes |
| Power and level | Yes | Yes |
| Power one light from its row, hold the row to find it | Find only on Lights | Yes |
| Look controls of every type: slider, stepper, select, toggle, colour, palette | Sliders only | Yes |
| Colours: change, keep as a set | Partly | Yes |
| Save the tuned look as a new look | No | Yes |
| Recent looks, the last four, tap and hold | No | Yes |
| Room scenes: apply, hold to try, save, rename, update to now, delete | No | Yes |
| Transition style and length, stored on the light | No | Yes |
| Off timer: 15, 30, 60, 120 minutes | No | Yes |
| Schedules: on, off, on between, days, scene, pause, remove | No | Yes |
| Lock: for how long, every night, unlock, take back | No | Yes |
| Rename and arrange: names, drag order, move a light to a room, new room | No | Yes |
| Light software: versions, update, update by itself, which light leads room sync | Setup rows only | Yes |
| Sound level of looks that hear sound | Yes | Yes |

## Looks

| Feature | Directions | Full |
| -- | -- | -- |
| Mine, gallery groups, Examples | Mine and Gallery | Yes |
| Presets under a look | No | Yes |
| "Plays on X only" for looks a light cannot play | No | Yes |
| Which lights a look goes to, from Looks | No | Yes |
| Tap plays, hold tries | Yes | Yes |
| Delete, copy, export, add from a file, fetch published | No | Yes, in edit mode |

## Edit (the patch engine)

| Feature | Directions | Full |
| -- | -- | -- |
| Live strip that stays while the rest scrolls | Yes | Yes |
| Layers: add, mute, solo, order, duplicate, copy, paste, remove, blend, opacity | Blend and opacity | Yes |
| Source of a layer: emitter kind and its settings | Name only | Yes |
| Warps: add, remove, order, settings | Names only | Yes |
| Master: opacity, speed, colour shift, reshuffle | Speed and opacity | Yes |
| Colour of a layer: palette, offset, span; palette library; save a palette | No | Yes |
| Movers: kind, rate, shape, depth; macros; links as a list; "move with" from any number | Add only | Yes |
| Controls on the Room screen: show, rename, range, order, hide | No | Yes |
| Fragments: save a layer, pull one in | No | Yes |
| Randomise: roll, keep parts, history, back | No | Yes |
| Save: name, notes, size against 3.8 KB, save as preset | Size only | Yes |
| Light too old to edit: plain message | No | Yes |

## Lights

| Feature | Directions | Full |
| -- | -- | -- |
| Add a light: scan, flash, name, room, or by address | No | Yes |
| Find no lights: search again | No | Yes |
| Room sync order and switch | Yes | Yes, in Rename and arrange |

## Shape of the full prototype

One look: the design system as it stands (black and white, the only colour is the light). Every part is built from the
design system and composites, so no page carries its own look.

```text
Home ── tap a room ──> Room ──> Looks
  │                     ├────> Edit: Layers, Colour, Motion, Controls, Roll
  │                     └────> sheets: Off timer, Schedules, Lock, Arrange, Software, Transition
  └── Add a light
```

Tap acts, hold shows. This is the only gesture rule: a look, a scene or a recent look plays on a tap and plays until
release on a hold. A light row powers on a tap and shows white on a hold.
