/*
 * A look as the pages show it: its name, its few controls, its colours and what it needs from a
 * light. The shape comes from the animation a light plays, so a look from the library and a look
 * that only a light holds read the same.
 */
import { isList, patchDocumentSchema, type Animation, type Light, type Look, type Manifest, type Parameter, type PatchDocument, type Preset } from '@illumigoon/schemas';
import { channelsOf, hexOf } from './colour';

type ControlKind = 'slider' | 'toggle' | 'stepper' | 'select';

export type Control = {
  readonly id: string;
  readonly name: string;
  readonly min: number;
  readonly max: number;
  readonly initial: number;
  /** How far one move of the control goes. */
  readonly step: number;
  readonly kind: ControlKind;
  readonly unit?: string;
  readonly options?: readonly string[];
};

export type ControlValues = Readonly<Record<string, number>>;

/** A control that holds colours: a palette of some stops, or one colour. */
export type ColourControl = {
  readonly id: string;
  readonly name: string;
  readonly min: number;
  readonly max: number;
  readonly isSingle: boolean;
};

export type PresetView = { readonly id: string; readonly name: string; readonly values: Readonly<Record<string, unknown>> };

export const LOOK_GROUPS = ['Mine', 'Gallery', 'Examples', 'Built in'] as const;
type LookGroupName = (typeof LOOK_GROUPS)[number];

export type LookView = {
  readonly id: string;
  readonly name: string;
  readonly group: LookGroupName;
  readonly animation: Animation;
  readonly controls: readonly Control[];
  readonly colourControls: readonly ColourControl[];
  /** It moves with sound. */
  readonly audio: boolean;
  /** The size a light must hold. Lights before 1.2.454 hold less. */
  readonly bytes: number;
  readonly isPatch: boolean;
  /** It is a look of the household, so a person can delete it. */
  readonly isMine: boolean;
  readonly presets: readonly PresetView[];
};

/** The size above which lights before 1.2.454 cannot play a look. */
const LONG_LOOK = 3400;
const SOUND_MOVERS = new Set(['audio_band', 'beat', 'tempo', 'threshold', 'envelope']);
const GROUP_NAMES: Readonly<Record<Look['group'], LookGroupName>> = { mine: 'Mine', gallery: 'Gallery', examples: 'Examples' };
const KINDS: Readonly<Record<string, ControlKind>> = { slider: 'slider', toggle: 'toggle', stepper: 'stepper', select: 'select' };

/** The patch document of an animation, or null when the animation is built in or is not a document. */
export function documentOf(animation: Animation): PatchDocument | null {
  if (animation.type !== 'patch') return null;
  const parsed = patchDocumentSchema.safeParse(animation.params);
  return parsed.success ? parsed.data : null;
}

/** The id of the look that is a built-in animation of a light without the patch engine. */
const builtInId = (type: string) => `built-in-${type}`;

/** The parameters a person can change: the surface of a patch, or the parameters of a built-in animation. */
function parametersOf(animation: Animation, manifests: readonly Manifest[]): readonly Parameter[] {
  if (animation.type === 'patch') return documentOf(animation)?.surface ?? [];
  return manifests.find((manifest) => manifest.id === animation.type)?.parameters ?? [];
}

/** What a parameter holds now. A patch keeps it in the parameter; a built-in animation keeps it beside. */
function held(animation: Animation, parameter: Parameter): unknown {
  if (animation.type === 'patch') return parameter.default;
  return animation.params[parameter.key] ?? parameter.default;
}

function asNumber(value: unknown): number {
  if (typeof value === 'boolean') return value ? 1 : 0;
  return typeof value === 'number' ? value : 0;
}

/** A slider without a step from the light moves in a hundred steps. Every other control counts whole numbers. */
function stepOf(parameter: Parameter, kind: ControlKind, span: number): number {
  if (parameter.step !== undefined && parameter.step > 0) return parameter.step;
  return kind === 'slider' ? span / 100 : 1;
}

function controlOf(animation: Animation, parameter: Parameter): Control | null {
  const kind = KINDS[parameter.type];
  if (!kind) return null;
  const options = parameter.options ?? [];
  const min = parameter.min ?? 0;
  const max = parameter.max ?? (kind === 'select' ? Math.max(0, options.length - 1) : 1);
  return {
    id: parameter.key,
    name: parameter.label ?? parameter.key,
    min,
    max,
    initial: asNumber(held(animation, parameter)),
    step: stepOf(parameter, kind, max - min),
    kind,
    ...(parameter.unit ? { unit: parameter.unit } : {}),
    ...(kind === 'select' ? { options } : {}),
  };
}

function colourControlOf(parameter: Parameter): ColourControl | null {
  if (parameter.type === 'color_picker') return { id: parameter.key, name: parameter.label ?? 'Colour', min: 1, max: 1, isSingle: true };
  if (parameter.type !== 'palette') return null;
  return { id: parameter.key, name: parameter.label ?? 'Colours', min: parameter.min ?? 1, max: parameter.max ?? 8, isSingle: false };
}

function usesSound(animation: Animation): boolean {
  if (animation.type !== 'patch') return /audio|fft|bass|brush|prism/.test(animation.type);
  return Object.values(documentOf(animation)?.modulators ?? {}).some((mover) => SOUND_MOVERS.has(mover.type));
}

type Source = {
  readonly id: string;
  readonly name: string;
  readonly group: LookGroupName;
  readonly animation: Animation;
};

function viewOf(source: Source, manifests: readonly Manifest[], presets: readonly Preset[]): LookView {
  const { animation } = source;
  const parameters = parametersOf(animation, manifests);
  return {
    ...source,
    controls: parameters.flatMap((parameter) => controlOf(animation, parameter) ?? []),
    colourControls: parameters.flatMap((parameter) => colourControlOf(parameter) ?? []),
    audio: usesSound(animation),
    bytes: JSON.stringify(animation).length,
    isPatch: animation.type === 'patch',
    isMine: source.group === 'Mine',
    presets: presets.filter((preset) => preset.lookName === source.name).map(({ id, name, values }) => ({ id, name, values })),
  };
}

/** Every look a person can play: the library, then the built-in animations of the lights that have some. */
export function looksOf(looks: readonly Look[], lights: readonly Light[], presets: readonly Preset[]): readonly LookView[] {
  const manifests = new Map(lights.flatMap((light) => light.manifests).map((manifest) => [manifest.id, manifest]));
  const all = [...manifests.values()];
  const library = looks.map((look) => viewOf({ id: look.id, name: look.name, group: GROUP_NAMES[look.group], animation: look.animation }, all, presets));
  const builtIn = all.map((manifest) =>
    viewOf({ id: builtInId(manifest.id), name: manifest.name, group: 'Built in', animation: { type: manifest.id, params: {} } }, all, presets),
  );
  return [...library, ...builtIn];
}

const nameOf = (animation: Animation) => (typeof animation.params['name'] === 'string' ? animation.params['name'] : '');

/**
 * The look a light plays, with the control positions the light holds. It is the look of the library with
 * the same name when there is one; else a look that exists only on the light.
 */
export function playingLook(animation: Animation, looks: readonly LookView[], manifests: readonly Manifest[]): LookView {
  const known =
    animation.type === 'patch'
      ? looks.find((look) => look.isPatch && look.name === nameOf(animation))
      : looks.find((look) => look.id === builtInId(animation.type));
  const source = known ?? { id: `playing-${nameOf(animation) || animation.type}`, name: nameOf(animation) || 'A look', group: 'Mine' as const, animation };
  return { ...viewOf({ id: source.id, name: source.name, group: source.group, animation }, manifests, []), presets: known?.presets ?? [], isMine: known?.isMine ?? false };
}

/** The colours of one colour control, as `#rrggbb`. */
export function coloursOf(animation: Animation, manifests: readonly Manifest[], controlId: string | undefined): readonly string[] {
  const parameter = parametersOf(animation, manifests).find((candidate) => candidate.key === controlId);
  if (!parameter) return [];
  const value = held(animation, parameter);
  const list = isList(value) ? value : [value];
  return list.flatMap((entry) => hexOf(entry) ?? []);
}

/** The value a light takes for a colour control. */
export function colourValue(control: ColourControl, colours: readonly string[]): unknown {
  const channels = colours.map((colour) => channelsOf(colour));
  return control.isSingle ? channels[0] : channels;
}

/** The value a light takes for a control: a toggle is true or false, the others are numbers. */
export function controlValue(control: Control, value: number): unknown {
  return control.kind === 'toggle' ? value > 0 : value;
}

/** Why a light cannot play a look, or null when it can. */
export function cannotPlay(look: LookView, light: Light, isBeforeLongLooks: boolean): boolean {
  if (!look.isPatch) return !light.manifests.some((manifest) => builtInId(manifest.id) === look.id);
  if (!light.playsPatches) return true;
  return look.bytes > LONG_LOOK && isBeforeLongLooks;
}
