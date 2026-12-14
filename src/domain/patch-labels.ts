/* Names for the numbers of a look, and the shape of a mover over time, so Build can show both. */
import { EMITTER_NODES, WARP_NODES } from './catalog';
import { findNode, type EditLayer, type EditMover, type EditPatch } from './patch-edit';

/** Where a number of a layer lives: `<layer id>.<emitter|colour|layer|warp id>.<key>`. */
export function targetOf(layer: EditLayer, part: string, key: string): string {
  return `${layer.id}.${part}.${key}`;
}

const words = (text: string) => text.replaceAll(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();

function layerLabel(layer: EditLayer, part: string, key: string): string {
  if (part === 'layer') return 'opacity';
  if (part === 'colour' || part === 'palette') return `colour ${words(key).replace('palette ', '')}`;
  const warp = layer.warps.find((item) => item.id === part);
  const node = warp ? findNode(WARP_NODES, warp.kind) : findNode(EMITTER_NODES, layer.emitter);
  return (node.params.find((parameter) => parameter.key === key)?.label ?? words(key)).toLowerCase();
}

/** A short name for a number, such as "Layer 2 zoom". */
export function targetLabel(patch: EditPatch, target: string): string {
  const [node = '', part = '', key = ''] = target.split('.');
  if (node === 'G') return `Whole look ${words(key || part)}`;
  if (node.startsWith('M')) return `Mover ${words(part)}`;
  const index = patch.layers.findIndex((layer) => layer.id === node);
  const layer = patch.layers[index];
  return layer ? `Layer ${index + 1} ${layerLabel(layer, part, key)}` : 'A removed layer';
}

/** A kick that stands in for sound where the app does not hear the room, from 0 to 1. */
export function fakeBeat(seconds: number): number {
  return Math.exp(-((seconds * (124 / 60)) % 1) * 5);
}

/** What a mover does over time, from -1 to 1, so the interface can draw it. */
export function moverWave(mover: EditMover): (seconds: number) => number {
  const rate = mover.settings['rate'] ?? 0.5;
  const period = Math.max(0.1, mover.settings['period'] ?? 2);
  const knob = mover.settings['knob'] ?? 0.5;
  return (seconds) => {
    if (mover.kind === 'lfo') return Math.sin(seconds * Math.PI * 2 * rate);
    if (mover.kind === 'periodic') return ((seconds % period) / period) * 2 - 1;
    if (mover.kind === 'macro') return knob * 2 - 1;
    return fakeBeat(seconds) * 2 - 1;
  };
}
