/*
 * The house as the pages show it, made from what the API holds: the lights, the library and the
 * settings of the household. Every function here is plain: the same input gives the same view.
 */
import type { Animation, House, Library, Light, Manifest, NewLight, Palette, Scene, ScheduleEntry, Settings } from '@illumigoon/schemas';
import { hexOf } from './colour';
import { cannotPlay, coloursOf, documentOf, looksOf, playingLook, type ControlValues, type LookView } from './look-view';
import { daysOfMask, timeOf, timeOfMoment } from './times';

export type LightView = {
  readonly id: string;
  readonly name: string;
  readonly roomId: string;
  readonly on: boolean;
  readonly version: string;
  /** A newer version that waits for this light, or null. */
  readonly updateVersion: string | null;
  readonly answering: boolean;
  /** It can play the looks that are too long for lights before 1.2.454. */
  readonly playsLong: boolean;
  /** It runs the engine that plays looks made of layers. */
  readonly playsPatches: boolean;
  readonly keepsSchedules: boolean;
  /** The other lights of the room follow the clock of this one. */
  readonly leads: boolean;
  readonly light: Light;
};

export type RoomView = { readonly id: string; readonly name: string };

/** What a room or a light plays now. */
export type Play = {
  readonly on: boolean;
  /** 0 to 100. */
  readonly level: number;
  readonly look: LookView;
  readonly animation: Animation;
  /** The colours a person sees: of the first colour control, else of the layers. */
  readonly colours: readonly string[];
  /** The colours of each colour control, by the id of the control. */
  readonly coloursBy: Readonly<Record<string, readonly string[]>>;
  readonly values: ControlValues;
};

export type SceneView = {
  readonly id: string;
  readonly name: string;
  /** Null for a scene of the whole house. */
  readonly roomId: string | null;
  readonly colours: readonly string[];
  readonly playing: boolean;
  readonly scene: Scene;
};

export type ScheduleView = {
  readonly id: string;
  readonly roomId: string;
  readonly kind: 'on' | 'off' | 'between';
  readonly at: string;
  readonly until: string | null;
  readonly days: readonly number[];
  /** The name of the look it starts, or "On" and "Off". */
  readonly what: string;
  readonly colours: readonly string[];
  readonly paused: boolean;
};

type TimerView = { readonly minutes: number; readonly endsAt: number };
export type LockView = { readonly until: string; readonly endsAt: number; readonly isMine: boolean };
type NightlyView = { readonly start: string; readonly end: string; readonly isMine: boolean };
type TransitionView = {
  readonly id: string;
  readonly seconds: number;
  readonly options: readonly { readonly id: string; readonly name: string }[];
};

export type HouseView = {
  /** The moment the view is for, in milliseconds. */
  readonly now: number;
  readonly lights: readonly LightView[];
  /** The rooms that hold a light, in the order of the household. */
  readonly rooms: readonly RoomView[];
  /** Every room, also one that waits for its first light. */
  readonly allRooms: readonly RoomView[];
  readonly plays: Readonly<Record<string, Play>>;
  /** What each light plays, by the id of the light. */
  readonly lightPlays: Readonly<Record<string, Play>>;
  readonly looks: readonly LookView[];
  /** The last looks of each room, newest first. */
  readonly recent: Readonly<Record<string, readonly LookView[]>>;
  readonly palettes: readonly Palette[];
  readonly scenes: readonly SceneView[];
  readonly schedules: readonly ScheduleView[];
  readonly timers: Readonly<Record<string, TimerView>>;
  readonly locks: Readonly<Record<string, LockView>>;
  readonly nightly: Readonly<Record<string, NightlyView>>;
  readonly transitions: Readonly<Record<string, TransitionView>>;
  readonly newLights: readonly NewLight[];
  readonly isSearching: boolean;
  /** Every light takes new software by itself. */
  readonly autoUpdate: boolean;
  readonly library: Library;
  readonly settings: Settings;
};

/** The id of the entry a light keeps for the off timer. The minutes a person chose are in it. */
export const TIMER_ID = 'timer-';
const WHITE = ['#ffffff'];

function isBefore(version: string, floor: readonly number[]): boolean {
  const parts = version.split('.').map(Number);
  for (const [index, wanted] of floor.entries()) {
    const part = parts[index] ?? 0;
    if (part !== wanted) return part < wanted;
  }
  return false;
}

/** Lights before 1.2.454 hold only the shorter looks. */
const isBeforeLongLooks = (version: string) => isBefore(version, [1, 2, 454]);

function ordered<Item>(items: readonly Item[], order: readonly string[], idOf: (item: Item) => string): readonly Item[] {
  const place = (item: Item) => {
    const index = order.indexOf(idOf(item));
    return index === -1 ? order.length : index;
  };
  return items.toSorted((a, b) => place(a) - place(b));
}

function lightView(light: Light): LightView {
  return {
    id: light.id,
    name: light.name,
    roomId: light.roomId,
    on: light.isOn,
    version: light.firmwareVersion,
    updateVersion: light.updateVersion,
    answering: light.isOnline,
    playsLong: !isBeforeLongLooks(light.firmwareVersion),
    playsPatches: light.playsPatches,
    keepsSchedules: light.keepsSchedules,
    leads: light.isMaster,
    light,
  };
}

/** The colours a person sees in an animation. */
function displayColours(animation: Animation, look: LookView, manifests: readonly Manifest[]): readonly string[] {
  const held = coloursOf(animation, manifests, look.colourControls[0]?.id);
  if (held.length > 0) return held;
  const layers = Object.values(documentOf(animation)?.layers ?? {});
  const entries = layers.flatMap((layer) => layer.colour?.palette?.entries ?? []).flatMap((entry) => hexOf(entry) ?? []);
  return entries.length > 0 ? entries.slice(0, 8) : WHITE;
}

function playOfState(state: { readonly isOn: boolean; readonly brightness: number }, animation: Animation, looks: readonly LookView[], manifests: readonly Manifest[]): Play {
  const look = playingLook(animation, looks, manifests);
  return {
    on: state.isOn,
    level: Math.round(state.brightness * 100),
    look,
    animation,
    colours: displayColours(animation, look, manifests),
    coloursBy: Object.fromEntries(look.colourControls.map((control) => [control.id, coloursOf(animation, manifests, control.id)])),
    values: Object.fromEntries(look.controls.map((control) => [control.id, control.initial])),
  };
}

/** What one light plays. Null until the light said what it plays. */
function playOfLight(light: Light, looks: readonly LookView[]): Play | null {
  return light.animation ? playOfState(light, light.animation, looks, light.manifests) : null;
}

/** The light plays this look now. */
export function playsSame(light: Light, look: LookView): boolean {
  return light.animation !== null && playingLook(light.animation, [look], light.manifests).id === look.id;
}

function sameLook(a: Animation | null, b: Animation): boolean {
  if (a?.type !== b.type) return false;
  return a.type !== 'patch' || a.params['name'] === b.params['name'];
}

function sceneView(scene: Scene, lights: readonly Light[], looks: readonly LookView[]): SceneView {
  const live = new Map(lights.map((light) => [light.id, light]));
  const playing =
    scene.lights.length > 0 &&
    scene.lights.every((kept) => {
      const light = live.get(kept.id);
      return light?.isOn === kept.is_on && (!kept.is_on || sameLook(light.animation, kept.animation));
    });
  const colours = scene.lights
    .filter((kept) => kept.is_on)
    .flatMap((kept) => {
      const list = displayColours(kept.animation, playingLook(kept.animation, looks, live.get(kept.id)?.manifests ?? []), []);
      return [list[0] ?? '#ffffff', list.at(-1) ?? '#ffffff'];
    });
  return { id: scene.id, name: scene.name, roomId: scene.roomId, colours: [...new Set(colours)], playing, scene };
}

const scheduleTimes = (entry: ScheduleEntry) => ({
  at: timeOf(entry.at ?? 0),
  until: entry.until === undefined ? null : timeOf(entry.until),
  days: daysOfMask(entry.days ?? 127),
});

/** The colours of the look a time starts. A time with no look shows what the light plays now. */
function scheduleColours(entry: ScheduleEntry, light: Light, looks: readonly LookView[], look: LookView | null): readonly string[] {
  const animation = entry.state.animation;
  if (animation && look) return displayColours(animation, look, light.manifests);
  const now = light.animation ? playOfLight(light, looks) : null;
  return now?.colours ?? WHITE;
}

function scheduleView(entry: ScheduleEntry, light: Light, looks: readonly LookView[]): ScheduleView {
  const animation = entry.state.animation;
  const look = animation ? playingLook(animation, looks, light.manifests) : null;
  const isOff = entry.state.is_on === false;
  return {
    id: entry.id,
    roomId: light.roomId,
    kind: kindOf(isOff, entry.until !== undefined),
    ...scheduleTimes(entry),
    what: isOff ? 'Off' : (look?.name ?? 'On'),
    colours: scheduleColours(entry, light, looks, look),
    paused: entry.enabled === false,
  };
}

function schedulesOf(lights: readonly Light[], looks: readonly LookView[]): readonly ScheduleView[] {
  const seen = new Map<string, ScheduleView>();
  for (const light of lights) {
    for (const entry of light.schedule) {
      const key = `${light.roomId}/${entry.id}`;
      if (!entry.id.startsWith(TIMER_ID) && !seen.has(key)) seen.set(key, scheduleView(entry, light, looks));
    }
  }
  return [...seen.values()].toSorted((a, b) => a.at.localeCompare(b.at));
}

function timersOf(lights: readonly Light[], now: number): Readonly<Record<string, TimerView>> {
  const timers: Record<string, TimerView> = {};
  for (const light of lights) {
    const entry = light.schedule.find((item) => item.id.startsWith(TIMER_ID) && (item.at_utc ?? 0) * 1000 > now);
    if (entry) timers[light.roomId] = { minutes: Number(entry.id.slice(TIMER_ID.length)), endsAt: (entry.at_utc ?? 0) * 1000 };
  }
  return timers;
}

function byRoom<Value>(lights: readonly Light[], read: (light: Light) => Value | null): Readonly<Record<string, Value>> {
  const found: Record<string, Value> = {};
  for (const light of lights) {
    const value = read(light);
    if (value !== null && !(light.roomId in found)) found[light.roomId] = value;
  }
  return found;
}

function transitionOf(light: Light): TransitionView | null {
  if (light.transitions.length === 0) return null;
  return {
    id: light.transition?.id ?? light.transitions[0]?.id ?? '',
    seconds: Math.round((light.transition?.ms ?? 1000) / 100) / 10,
    options: light.transitions.map(({ id, name }) => ({ id, name })),
  };
}

function roomPlays(lights: readonly Light[], looks: readonly LookView[]): Readonly<Record<string, Play>> {
  const plays: Record<string, Play> = {};
  for (const light of lights) {
    const play = light.isOnline || !(light.roomId in plays) ? playOfLight(light, looks) : null;
    const merged = mergedPlay(plays[light.roomId], play, light);
    if (merged) plays[light.roomId] = merged;
  }
  return plays;
}

/** The play of a light that is on wins, and the room is on when one of its lights is on. */
function mergedPlay(held: Play | undefined, play: Play | null, light: Light): Play | undefined {
  const isBetter = play !== null && (held === undefined || (!held.on && play.on));
  if (isBetter) return play;
  if (held && light.isOn && !held.on) return { ...held, on: true };
  return held;
}

function kindOf(isOff: boolean, hasEnd: boolean): 'off' | 'on' | 'between' {
  if (isOff) return 'off';
  return hasEnd ? 'between' : 'on';
}

/** A light that has no room yet, such as one that has not said where it is, still needs a name to press. */
const NO_ROOM = 'No room';

const roomView = (id: string): RoomView => ({ id, name: id === '' ? NO_ROOM : id });

/** The whole view. `now` is the moment the view is for, so a lock that ended does not show. */
export function viewOfHouse(house: House, library: Library, settings: Settings, now: number): HouseView {
  const withLights = [...new Set(house.lights.map((light) => light.roomId))].toSorted((a, b) => a.localeCompare(b));
  const roomIds = ordered([...new Set([...settings.roomOrder, ...withLights])], settings.roomOrder, (id) => id);
  const lights = roomIds.flatMap((roomId) => {
    const inRoom = house.lights.filter((light) => light.roomId === roomId).toSorted((a, b) => a.name.localeCompare(b.name));
    return ordered(inRoom, settings.lightOrders[roomId] ?? [], (light) => light.id);
  });
  const looks = looksOf(library.looks, lights, library.presets);
  const byId = new Map(looks.map((look) => [look.id, look]));
  return {
    now,
    lights: lights.map((light) => lightView(light)),
    rooms: roomIds.filter((id) => withLights.includes(id)).map((id) => roomView(id)),
    allRooms: roomIds.map((id) => roomView(id)),
    plays: roomPlays(lights, looks),
    lightPlays: Object.fromEntries(lights.flatMap((light) => {
      const play = playOfLight(light, looks);
      return play ? [[light.id, play]] : [];
    })),
    looks,
    recent: Object.fromEntries(
      Object.entries(settings.recentLooks).map(([roomId, ids]) => [roomId, ids.flatMap((id) => byId.get(id) ?? [])]),
    ),
    palettes: library.palettes,
    scenes: library.scenes.map((scene) => sceneView(scene, lights, looks)),
    schedules: schedulesOf(lights, looks),
    timers: timersOf(lights, now),
    locks: byRoom(lights, (light) =>
      light.lock && light.lock.until > now ? { until: timeOfMoment(light.lock.until), endsAt: light.lock.until, isMine: light.lock.isMine } : null,
    ),
    nightly: byRoom(lights, (light) =>
      light.nightlyLock ? { start: timeOf(light.nightlyLock.start), end: timeOf(light.nightlyLock.end), isMine: light.nightlyLock.isMine } : null,
    ),
    transitions: byRoom(lights, transitionOf),
    newLights: house.newLights,
    isSearching: house.isSearching,
    autoUpdate: lights.length > 0 && lights.every((light) => light.otaAuto),
    library,
    settings,
  };
}

/** The lights of a target that cannot play a look. */
export function lightsThatCannot(look: LookView, lights: readonly LightView[]): readonly LightView[] {
  return lights.filter((item) => cannotPlay(look, item.light, !item.playsLong));
}
