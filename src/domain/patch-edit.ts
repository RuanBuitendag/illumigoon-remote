import { useState } from 'react';
import { EMITTER_NODES, MODULATOR_NODES, WARP_NODES, type CatalogNode } from './catalog';
import type { Layer, MatrixRow, Modulator, Parameter, PatchDocument, WarpNode } from '@illumigoon/schemas';

/*
 * A look while a person builds it. `patch-document.ts` reads it from the document a light plays and
 * writes it back. Each part keeps the document node it came from in `raw`, so what the app does not
 * show (triggers, wave shapes, the links between movers) stays in the look.
 *
 * A number in the look has an address: `L0.emitter.count`, `L0.<warp id>.zoom`, `L0.layer.opacity`,
 * `M3.rate` for a mover, `G.speed` for the whole look.
 */

export type NodeSettings = Readonly<Record<string, number>>;

export type EditWarp = { readonly id: string; readonly kind: string; readonly settings: NodeSettings; readonly bypass: boolean; readonly raw: WarpNode };

export type EditLayer = {
  readonly id: string;
  readonly emitter: string;
  readonly settings: NodeSettings;
  readonly warps: readonly EditWarp[];
  readonly blend: string;
  readonly opacity: number;
  readonly colours: readonly string[];
  readonly paletteOffset: number;
  readonly paletteSpan: number;
  readonly muted: boolean;
  readonly solo: boolean;
  readonly raw: Layer;
};

export type EditMover = { readonly id: string; readonly kind: string; readonly settings: NodeSettings; readonly raw: Modulator };

/** One matrix row: a mover drives one number by an amount from -1 to 1. */
export type EditLink = {
  readonly id: string;
  readonly moverId: string;
  readonly target: string;
  readonly amount: number;
  /** The row of the document it came from. A new link has none. */
  readonly raw?: MatrixRow;
};

/** One control on the Room screen. */
export type EditControl = {
  readonly id: string;
  readonly name: string;
  readonly target: string;
  readonly shown: boolean;
  /** The part of the number's range the control covers, each end from 0 to 1. The whole range when left out. */
  readonly range?: readonly [number, number];
  /** The control of the document it came from. A new control has none. */
  readonly raw?: Parameter;
};

export type EditPatch = {
  readonly name: string;
  readonly layers: readonly EditLayer[];
  readonly master: { readonly opacity: number; readonly speed: number; readonly hueShift: number };
  readonly movers: readonly EditMover[];
  readonly links: readonly EditLink[];
  readonly controls: readonly EditControl[];
  readonly raw: PatchDocument;
};


let lastId = 0;
export function newId(prefix: string): string {
  lastId += 1;
  return `${prefix}${lastId}`;
}

/** The lowest slot number no part uses. A light keeps layers and movers in numbered slots. */
function freeSlot(prefix: string, used: readonly { readonly id: string }[]): string {
  const taken = new Set(used.map((item) => item.id));
  let slot = 0;
  while (taken.has(`${prefix}${slot}`)) slot += 1;
  return `${prefix}${slot}`;
}

export function findNode(nodes: readonly CatalogNode[], id: string): CatalogNode {
  const node = nodes.find((item) => item.id === id) ?? nodes[0];
  if (!node) throw new Error(`The catalog has no part ${id}`);
  return node;
}

function initialSettings(node: CatalogNode): NodeSettings {
  return Object.fromEntries(node.params.map((parameter) => [parameter.key, parameter.initial]));
}

function makeLayer(id: string, emitter: string, colours: readonly string[]): EditLayer {
  const settings = initialSettings(findNode(EMITTER_NODES, emitter));
  return {
    id,
    emitter,
    settings,
    warps: [],
    blend: 'add',
    opacity: 1,
    colours,
    paletteOffset: 0,
    paletteSpan: 1,
    muted: false,
    solo: false,
    raw: { emitter: { type: emitter, params: settings }, colour: { index: 'u' } },
  };
}

function makeWarp(kind: string): EditWarp {
  const settings = initialSettings(findNode(WARP_NODES, kind));
  return { id: newId('warp'), kind, settings, bypass: false, raw: { type: kind, params: settings } };
}

function makeMover(kind: string, movers: readonly EditMover[]): EditMover {
  const settings = initialSettings(findNode(MODULATOR_NODES, kind));
  return { id: freeSlot('M', movers), kind, settings, raw: { type: kind, params: settings } };
}

export function blankPatch(name: string, colours: readonly string[]): EditPatch {
  return { name, layers: [makeLayer('L0', 'perlin', colours)], master: { opacity: 1, speed: 1, hueShift: 0 }, movers: [], links: [], controls: [], raw: { layers: {}, modulators: {}, matrix: [] } };
}


/** One of the items by chance. The fallback when there is none. */
const pick = <T,>(items: readonly T[], fallback: T): T => items[Math.floor(Math.random() * items.length)] ?? fallback;

/** Parts that a roll may change; the person keeps the others. */
export type RollParts = { readonly sources: boolean; readonly warps: boolean; readonly colours: boolean; readonly motion: boolean };

type Palettes = readonly (readonly string[])[];

const EMITTER_IDS = EMITTER_NODES.map((node) => node.id);
const WARP_IDS = WARP_NODES.map((node) => node.id);

function rollLayer(layer: EditLayer, parts: RollParts, palettes: Palettes): EditLayer {
  const emitter = parts.sources ? pick(EMITTER_IDS, layer.emitter) : layer.emitter;
  return {
    ...layer,
    emitter,
    settings: parts.sources ? initialSettings(findNode(EMITTER_NODES, emitter)) : layer.settings,
    warps: parts.warps ? WARP_IDS.slice(0, 2).map((first) => makeWarp(pick(WARP_IDS, first))) : layer.warps,
    colours: parts.colours ? pick(palettes, layer.colours) : layer.colours,
  };
}

/** New motion: each link gets a new amount. A look that nothing moves gets one slow mover on its first layer. */
function rollMotion(patch: EditPatch): Pick<EditPatch, 'movers' | 'links'> {
  if (patch.links.length > 0) {
    return { movers: patch.movers, links: patch.links.map((link) => ({ ...link, amount: Math.round((Math.random() * 2 - 1) * 100) / 100 })) };
  }
  const mover = makeMover('lfo', patch.movers);
  const first = patch.layers[0];
  const links = first ? [{ id: newId('link'), moverId: mover.id, target: `${first.id}.layer.opacity`, amount: 0.6 }] : [];
  return { movers: [...patch.movers, mover], links };
}

function rollPatch(patch: EditPatch, parts: RollParts, palettes: Palettes): EditPatch {
  const rolled = { ...patch, layers: patch.layers.map((layer) => rollLayer(layer, parts, palettes)) };
  const kept = parts.warps ? rolled.links.filter((link) => !/\.warp\d+\./.test(link.target)) : rolled.links;
  return parts.motion ? { ...rolled, ...rollMotion({ ...rolled, links: kept }) } : { ...rolled, links: kept };
}

/** A layer with the movers that drive it: what a person keeps as a part, and pulls into another look. */
export type EditPart = { readonly layer: EditLayer; readonly movers: readonly EditMover[]; readonly links: readonly EditLink[] };

export function partOfLayer(patch: EditPatch, layerId: string): EditPart | null {
  const layer = patch.layers.find((item) => item.id === layerId);
  if (!layer) return null;
  const links = patch.links.filter((link) => link.target.startsWith(`${layerId}.`));
  const movers = patch.movers.filter((mover) => links.some((link) => link.moverId === mover.id));
  return { layer, movers, links };
}

/** Puts a part into a look: the layer and its movers take free slots, and the links follow them. */
function withPart(patch: EditPatch, part: EditPart): EditPatch {
  const layerId = freeSlot('L', patch.layers);
  const ids = new Map<string, string>([[part.layer.id, layerId]]);
  let movers = patch.movers;
  for (const mover of part.movers) {
    const id = freeSlot('M', movers);
    ids.set(mover.id, id);
    movers = [...movers, { ...mover, id }];
  }
  const renamed = (address: string) => {
    const [node = '', ...rest] = address.split('.');
    return [ids.get(node) ?? node, ...rest].join('.');
  };
  const links = part.links.map((link) => ({ id: newId('link'), moverId: ids.get(link.moverId) ?? '', target: renamed(link.target), amount: link.amount }));
  return { ...patch, layers: [...patch.layers, { ...part.layer, id: layerId }], movers, links: [...patch.links, ...links] };
}

function moved<Item extends { readonly id: string }>(items: readonly Item[], id: string, by: number): readonly Item[] {
  const index = items.findIndex((item) => item.id === id);
  const target = index + by;
  const item = items[index];
  const other = items[target];
  if (!item || !other) return items;
  const next = [...items];
  next[index] = other;
  next[target] = item;
  return next;
}

const without = (links: readonly EditLink[], prefix: string) => links.filter((link) => !link.target.startsWith(prefix));

type LayerChange = (layer: EditLayer) => EditLayer;
type Change = (next: (current: EditPatch) => EditPatch) => void;

function layerEdits(change: Change) {
  const layer = (id: string, edit: LayerChange) =>
    change((current) => ({ ...current, layers: current.layers.map((item) => (item.id === id ? edit(item) : item)) }));
  const warp = (id: string, warpId: string, edit: (warp: EditWarp) => EditWarp) =>
    layer(id, (item) => ({ ...item, warps: item.warps.map((candidate) => (candidate.id === warpId ? edit(candidate) : candidate)) }));
  return {
    addLayer: (emitter: string) =>
      change((current) => ({
        ...current,
        layers: [...current.layers, makeLayer(freeSlot('L', current.layers), emitter, current.layers.at(-1)?.colours ?? ['#ffffff'])],
      })),
    removeLayer: (id: string) =>
      change((current) => ({ ...current, layers: current.layers.filter((item) => item.id !== id), links: without(current.links, `${id}.`) })),
    duplicateLayer: (id: string) =>
      change((current) => {
        const part = partOfLayer(current, id);
        return part ? withPart(current, { ...part, movers: [], links: [] }) : current;
      }),
    moveLayer: (id: string, by: number) => change((current) => ({ ...current, layers: moved(current.layers, id, by) })),
    setLayer: layer,
    toggleMute: (id: string) => layer(id, (item) => ({ ...item, muted: !item.muted })),
    toggleSolo: (id: string) => layer(id, (item) => ({ ...item, solo: !item.solo })),
    setEmitter: (id: string, emitter: string) =>
      change((current) => ({
        ...current,
        layers: current.layers.map((item) =>
          item.id === id ? { ...item, emitter, settings: initialSettings(findNode(EMITTER_NODES, emitter)) } : item,
        ),
        links: without(current.links, `${id}.emitter.`),
      })),
    setSetting: (id: string, key: string, value: number) => layer(id, (item) => ({ ...item, settings: { ...item.settings, [key]: value } })),
    addWarp: (id: string, kind: string) => layer(id, (item) => ({ ...item, warps: [...item.warps, makeWarp(kind)] })),
    removeWarp: (id: string, warpId: string) =>
      change((current) => ({
        ...current,
        layers: current.layers.map((item) => (item.id === id ? { ...item, warps: item.warps.filter((candidate) => candidate.id !== warpId) } : item)),
        links: without(current.links, `${id}.${warpId}.`),
      })),
    toggleWarp: (id: string, warpId: string) => warp(id, warpId, (item) => ({ ...item, bypass: !item.bypass })),
    setWarpSetting: (id: string, warpId: string, key: string, value: number) =>
      warp(id, warpId, (item) => ({ ...item, settings: { ...item.settings, [key]: value } })),
    /** Moves a warp earlier or later in its layer: warps act in order. */
    moveWarp: (id: string, warpId: string, by: number) => layer(id, (item) => ({ ...item, warps: moved(item.warps, warpId, by) })),
  };
}

function motionEdits(change: Change) {
  const mover = (moverId: string, edit: (mover: EditMover) => EditMover) =>
    change((current) => ({ ...current, movers: current.movers.map((item) => (item.id === moverId ? edit(item) : item)) }));
  const control = (id: string, edit: (control: EditControl) => EditControl) =>
    change((current) => ({ ...current, controls: current.controls.map((item) => (item.id === id ? edit(item) : item)) }));
  return {
    addMover: (kind: string) => change((current) => ({ ...current, movers: [...current.movers, makeMover(kind, current.movers)] })),
    removeMover: (moverId: string) =>
      change((current) => ({
        ...current,
        movers: current.movers.filter((item) => item.id !== moverId),
        links: without(current.links, `${moverId}.`).filter((link) => link.moverId !== moverId),
      })),
    setMoverSetting: (moverId: string, key: string, value: number) =>
      mover(moverId, (item) => ({ ...item, settings: { ...item.settings, [key]: value } })),
    /** "Move it with": one new mover and one link to the number. */
    moveWith: (kind: string, target: string) =>
      change((current) => {
        const added = makeMover(kind, current.movers);
        const link = { id: newId('link'), moverId: added.id, target, amount: 0.5 };
        return { ...current, movers: [...current.movers, added], links: [...current.links, link] };
      }),
    setLinkAmount: (linkId: string, amount: number) =>
      change((current) => ({ ...current, links: current.links.map((link) => (link.id === linkId ? { ...link, amount } : link)) })),
    removeLink: (linkId: string) => change((current) => ({ ...current, links: current.links.filter((link) => link.id !== linkId) })),
    /** "Show on Room": one surface control for the number. */
    showControl: (target: string, name: string) =>
      change((current) =>
        current.controls.some((item) => item.target === target)
          ? current
          : { ...current, controls: [...current.controls, { id: newId('control'), name, target, shown: true }] },
      ),
    renameControl: (id: string, name: string) => control(id, (item) => ({ ...item, name })),
    toggleControl: (id: string) => control(id, (item) => ({ ...item, shown: !item.shown })),
    setControlRange: (id: string, range: readonly [number, number]) => control(id, (item) => ({ ...item, range })),
    moveControl: (id: string, by: number) => change((current) => ({ ...current, controls: moved(current.controls, id, by) })),
  };
}

/** Every edit Build makes, with undo and the history of rolls. `palettes` are the colours a roll may pick. */
export function usePatchEdit(start: EditPatch, palettes: Palettes) {
  const [patch, setPatch] = useState(start);
  const [history, setHistory] = useState<readonly EditPatch[]>([]);
  const [rolls, setRolls] = useState<readonly EditPatch[]>([]);
  const [clipboard, setClipboard] = useState<EditPart | null>(null);

  const change: Change = (edit) => {
    setHistory((past) => [...past.slice(-30), patch]);
    setPatch(edit);
  };

  return {
    patch,
    canUndo: history.length > 0,
    undo: () => {
      setPatch(history.at(-1) ?? patch);
      setHistory((past) => past.slice(0, -1));
    },
    rename: (name: string) => change((current) => ({ ...current, name })),
    setMaster: (key: 'opacity' | 'speed' | 'hueShift', value: number) =>
      change((current) => ({ ...current, master: { ...current.master, [key]: value } })),
    ...layerEdits(change),
    ...motionEdits(change),
    copyLayer: (id: string) => setClipboard(partOfLayer(patch, id)),
    clipboard,
    pasteLayer: () => {
      if (clipboard) change((current) => withPart(current, clipboard));
    },
    /** Adds a kept part: its layer and the movers that drive it. */
    pullPart: (part: EditPart) => change((current) => withPart(current, part)),
    rolls,
    roll: (parts: RollParts) => {
      setRolls((current) => [patch, ...current].slice(0, 8));
      change((current) => rollPatch(current, parts, palettes));
    },
    rollBack: (index: number) => {
      const target = rolls[index];
      if (target) change(() => target);
    },
  };
}

export type PatchEdit = ReturnType<typeof usePatchEdit>;
