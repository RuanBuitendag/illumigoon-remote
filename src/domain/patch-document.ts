/*
 * Between the document a light plays and the look a person builds. A light keeps layers and movers
 * in numbered slots and names a warp by its place in the layer (`L0.warp2.zoom`); the editor gives
 * each warp an id, so a warp can move without a change to the links that drive it.
 */
import type { Animation, FragmentDocument, Layer, MatrixRow, Modulator, Parameter, PatchDocument, WarpNode } from '@illumigoon/schemas';
import { EMITTER_NODES, MODULATOR_NODES, WARP_NODES, type CatalogParameter } from './catalog';
import { channelsOf, hexOf, shownColour } from './colour';
import { findNode, newId, type EditControl, type EditLayer, type EditLink, type EditMover, type EditPart, type EditPatch, type EditWarp, type NodeSettings } from './patch-edit';

const WHITE = '#ffffff';

function numbers(params: Readonly<Record<string, unknown>> | undefined): NodeSettings {
  return Object.fromEntries(Object.entries(params ?? {}).filter((entry): entry is [string, number] => typeof entry[1] === 'number'));
}

const number = (value: unknown, fallback: number) => (typeof value === 'number' ? value : fallback);

function readWarp(raw: WarpNode): EditWarp {
  return { id: newId('warp'), kind: raw.type, settings: numbers(raw.params), bypass: raw.bypass ?? false, raw };
}

/** The entries as the light shows them, with the palette's multipliers baked in. */
function shownEntries(palette: NonNullable<Layer['colour']>['palette']): string[] {
  const saturation = number(palette?.params?.['saturation'], 1);
  const value = number(palette?.params?.['value'], 1);
  return (palette?.entries ?? []).flatMap((entry) => {
    const hex = hexOf(entry);
    return hex === null ? [] : [shownColour(hex, saturation, value)];
  });
}

function readColour(colour: Layer['colour']) {
  const colours = shownEntries(colour?.palette);
  const settings = colour?.params;
  return {
    colours: colours.length > 0 ? colours : [WHITE],
    paletteOffset: number(settings?.['paletteOffset'], 0),
    paletteSpan: number(settings?.['paletteSpan'], 1),
  };
}

function readLayer(slot: string, raw: Layer): EditLayer {
  return {
    id: `L${slot}`,
    emitter: raw.emitter.type,
    settings: numbers(raw.emitter.params),
    warps: (raw.warps ?? []).map((warp) => readWarp(warp)),
    blend: raw.blend ?? 'add',
    opacity: raw.opacity ?? 1,
    ...readColour(raw.colour),
    muted: raw.mute ?? false,
    solo: raw.solo ?? false,
    raw,
  };
}

function readLayers(layers: Readonly<Record<string, Layer>>): readonly EditLayer[] {
  return Object.entries(layers)
    .toSorted(([slotA, a], [slotB, b]) => (a.order ?? Number(slotA)) - (b.order ?? Number(slotB)))
    .map(([slot, raw]) => readLayer(slot, raw));
}

/** `L0.warp2.zoom` as the editor holds it: the place of the warp becomes its id. */
function readAddress(address: string, layers: readonly EditLayer[]): string {
  const [node = '', part = '', ...rest] = address.split('.');
  const place = /^warp(\d+)$/.exec(part);
  const warp = place ? layers.find((layer) => layer.id === node)?.warps[Number(place[1])] : undefined;
  return [node, warp?.id ?? part, ...rest].join('.');
}

function writeAddress(address: string, layers: readonly EditLayer[]): string {
  const [node = '', part = '', ...rest] = address.split('.');
  const place = layers.find((layer) => layer.id === node)?.warps.findIndex((warp) => warp.id === part) ?? -1;
  return [node, place < 0 ? part : `warp${place}`, ...rest].join('.');
}

function readLink(raw: MatrixRow, layers: readonly EditLayer[], movers: readonly EditMover[]): EditLink {
  const { src } = raw;
  const mover = typeof src === 'number' ? movers.find((item) => item.id === `M${String(src)}`) : movers.find((item) => item.raw.name === src);
  return { id: newId('link'), moverId: mover?.id ?? '', target: readAddress(raw.dst, layers), amount: raw.depth, raw };
}

function readControl(raw: Parameter, layers: readonly EditLayer[]): EditControl {
  return { id: raw.key, name: raw.label ?? raw.key, target: readAddress(raw.target ?? '', layers), shown: true, raw };
}

function hueShiftOf(document: PatchDocument | FragmentDocument): number {
  const warps = (document as PatchDocument).global?.['warps'];
  const hue = Array.isArray(warps) ? (warps as readonly WarpNode[]).find((warp) => warp.type === 'hue') : undefined;
  return number(hue?.params['shift'], 0);
}

function readParts(document: PatchDocument | FragmentDocument) {
  const layers = readLayers(document.layers);
  const movers = Object.entries(document.modulators).map(([slot, raw]): EditMover => ({ id: `M${slot}`, kind: raw.type, settings: numbers(raw.params), raw }));
  const links = document.matrix.map((row) => readLink(row, layers, movers));
  return { layers, movers, links };
}

/** The look a person builds, from the document a light plays. */
export function patchOfDocument(document: PatchDocument): EditPatch {
  const parts = readParts(document);
  return {
    name: document.name ?? 'A look',
    ...parts,
    master: { opacity: document.global?.opacity ?? 1, speed: document.global?.speed ?? 1, hueShift: hueShiftOf(document) },
    controls: (document.surface ?? []).map((parameter) => readControl(parameter, parts.layers)),
    raw: document,
  };
}

/** A kept part as the editor adds it to a look. Null when the part holds no layer. */
export function partOfFragment(document: FragmentDocument): EditPart | null {
  const { layers, movers, links } = readParts(document);
  const layer = layers[0];
  return layer ? { layer, movers, links } : null;
}

function writeWarp(warp: EditWarp): WarpNode {
  const { bypass, ...raw } = warp.raw;
  const params = warp.raw.type === warp.kind ? { ...warp.raw.params, ...warp.settings } : warp.settings;
  return { ...raw, type: warp.kind, params, ...(warp.bypass ? { bypass: true } : {}) };
}

function writeLayer(layer: EditLayer, order: number): Layer {
  const { mute, solo, ...raw } = layer.raw;
  const isSameEmitter = raw.emitter.type === layer.emitter;
  return {
    ...raw,
    emitter: { ...(isSameEmitter ? raw.emitter : {}), type: layer.emitter, params: { ...(isSameEmitter ? raw.emitter.params : {}), ...layer.settings } },
    colour: {
      ...raw.colour,
      params: { ...raw.colour?.params, paletteOffset: layer.paletteOffset, paletteSpan: layer.paletteSpan },
      // The entries already hold what the light shows, so the multipliers go to 1. Left at 2, they would lift a dark colour again.
      palette: { ...raw.colour?.palette, params: { ...raw.colour?.palette?.params, saturation: 1, value: 1 }, entries: layer.colours.map((colour) => colour.replace('#', '')) },
    },
    warps: layer.warps.map((warp) => writeWarp(warp)),
    blend: layer.blend,
    opacity: layer.opacity,
    order,
    ...(layer.muted ? { mute: true } : {}),
    ...(layer.solo ? { solo: true } : {}),
  };
}

function writeMover(mover: EditMover): Modulator {
  const params = mover.raw.type === mover.kind ? { ...mover.raw.params, ...mover.settings } : mover.settings;
  return { ...mover.raw, type: mover.kind, params };
}

const slotOf = (id: string) => id.slice(1);

function writeLink(link: EditLink, patch: Pick<EditPatch, 'layers' | 'movers'>): MatrixRow | null {
  const mover = patch.movers.find((item) => item.id === link.moverId);
  if (!mover) return null;
  return { ...link.raw, src: mover.raw.name ?? Number(slotOf(mover.id)), dst: writeAddress(link.target, patch.layers), depth: link.amount };
}

/** The catalog entry of the number at an address, for its range. */
function parameterOfTarget(patch: Pick<EditPatch, 'layers' | 'movers'>, target: string): CatalogParameter | undefined {
  const [node = '', part = '', key = ''] = target.split('.');
  const mover = patch.movers.find((item) => item.id === node);
  if (mover) return findNode(MODULATOR_NODES, mover.kind).params.find((parameter) => parameter.key === part);
  const layer = patch.layers.find((item) => item.id === node);
  const warp = layer?.warps.find((item) => item.id === part);
  if (warp) return findNode(WARP_NODES, warp.kind).params.find((parameter) => parameter.key === key);
  return part === 'emitter' && layer ? findNode(EMITTER_NODES, layer.emitter).params.find((parameter) => parameter.key === key) : undefined;
}

/** A control a person added: a slider from 0 to 100 over the range of the number, or the part of it they chose. */
function newControl(control: EditControl, patch: EditPatch): Parameter {
  const parameter = parameterOfTarget(patch, control.target);
  const low = parameter?.min ?? 0;
  const high = parameter?.max ?? 1;
  const [from, to] = control.range ?? [0, 1];
  return {
    key: control.id,
    label: control.name,
    type: 'slider',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    target: writeAddress(control.target, patch.layers),
    lo: low + (high - low) * from,
    hi: low + (high - low) * to,
    default: 50,
  };
}

/** A palette control shows the colours of its layer, so it follows the layer. */
function withLayerColours(parameter: Parameter, patch: EditPatch): Parameter {
  const [node = '', part = '', key = ''] = (parameter.target ?? '').split('.');
  const layer = patch.layers.find((item) => item.id === node);
  if (parameter.type !== 'palette' || part !== 'palette' || key !== 'entries' || !layer) return parameter;
  return { ...parameter, default: layer.colours.map((colour) => channelsOf(colour)) };
}

function writeControl(control: EditControl, patch: EditPatch): Parameter {
  if (!control.raw) return newControl(control, patch);
  const ranged = control.range ? { lo: newControl(control, patch)['lo'], hi: newControl(control, patch)['hi'] } : {};
  return withLayerColours({ ...control.raw, label: control.name, target: writeAddress(control.target, patch.layers), ...ranged }, patch);
}

function writeGlobal(patch: EditPatch) {
  const raw = patch.raw.global ?? {};
  const warps = Array.isArray(raw['warps']) ? (raw['warps'] as readonly WarpNode[]) : [];
  const hasHue = warps.some((warp) => warp.type === 'hue');
  const withHue = hasHue || patch.master.hueShift === 0 ? warps : [...warps, { type: 'hue', params: {} }];
  const shifted = withHue.map((warp) => (warp.type === 'hue' ? { ...warp, params: { ...warp.params, shift: patch.master.hueShift } } : warp));
  return { ...raw, opacity: patch.master.opacity, speed: patch.master.speed, ...(shifted.length > 0 ? { warps: shifted } : {}) };
}

function writeParts(patch: Pick<EditPatch, 'layers' | 'movers' | 'links'>) {
  return {
    layers: Object.fromEntries(patch.layers.map((layer, order) => [slotOf(layer.id), writeLayer(layer, order)])),
    modulators: Object.fromEntries(patch.movers.map((mover) => [slotOf(mover.id), writeMover(mover)])),
    matrix: patch.links.flatMap((link) => writeLink(link, patch) ?? []),
  };
}

/** The document a light plays, from the look a person builds. */
export function documentOfPatch(patch: EditPatch): PatchDocument {
  return {
    ...patch.raw,
    name: patch.name,
    ...writeParts(patch),
    global: writeGlobal(patch),
    surface: patch.controls.filter((control) => control.shown).map((control) => writeControl(control, patch)),
  };
}

export function animationOfPatch(patch: EditPatch): Animation {
  return { type: 'patch', params: documentOfPatch(patch) };
}

/** One layer alone, with what moves it, as an animation. Build shows each layer on its own strip. */
export function animationOfLayer(patch: EditPatch, layerId: string): Animation {
  const layers = patch.layers.filter((layer) => layer.id === layerId).map((layer) => ({ ...layer, muted: false, solo: false }));
  return animationOfPatch({ ...patch, layers, links: patch.links.filter((link) => !/^L\d+\./.test(link.target) || link.target.startsWith(`${layerId}.`)) });
}

/** A part alone as an animation, for its strip. */
export function animationOfPart(part: EditPart): Animation {
  return { type: 'patch', params: { name: 'part', ...writeParts({ layers: [{ ...part.layer, muted: false, solo: false }], movers: part.movers, links: part.links }) } };
}

/** A part to keep: one layer in slot 0, with the movers that drive it. */
export function fragmentOfPart(part: EditPart, name: string): FragmentDocument {
  const layer = { ...part.layer, id: 'L0', muted: false, solo: false };
  const links = part.links.map((link) => ({ ...link, target: link.target.replace(`${part.layer.id}.`, 'L0.') }));
  return { fragment: 'layer', name, ...writeParts({ layers: [layer], movers: part.movers, links }) };
}

/** The size a light must hold for the look, in bytes. */
export function patchBytes(patch: EditPatch): number {
  return JSON.stringify(animationOfPatch(patch)).length;
}
