/* Plain names for the parts of a look, and the limits of what a light holds. */

/** The firmware's limits, from `light_limits_res`. */
export const LIMITS = { layers: 8, warps: 8, modulators: 16, rows: 32, controls: 16, saveBytes: 3800 } as const;

/** Plain names for the emitter kinds, the thing a layer draws. */
export const EMITTERS: Readonly<Record<string, string>> = {
  line: 'Line',
  block: 'Block',
  wave: 'Wave',
  perlin: 'Noise',
  spawner: 'Shots',
  particles: 'Particles',
  bodies: 'Balls',
};

export const WARPS: Readonly<Record<string, string>> = {
  translate: 'Move',
  mirror: 'Mirror',
  tile: 'Repeat',
  scale: 'Zoom',
  ripple: 'Ripple',
  pinch: 'Pinch',
  wipe: 'Wipe',
  window: 'Window',
  dissolve: 'Dissolve',
  comb: 'Comb',
  hue: 'Hue',
  saturation: 'Saturation',
  invert: 'Invert',
  posterize: 'Posterize',
  duotone: 'Duotone',
  blur: 'Blur',
  fade: 'Trails',
};

export const BLENDS: Readonly<Record<string, string>> = {
  add: 'Add',
  over: 'Over',
  screen: 'Screen',
  multiply: 'Multiply',
  erase: 'Erase',
  mask: 'Mask',
};

/** "Move it" sources: the modulator kinds a person picks, by what moves the number. */
export const SOURCES: Readonly<Record<string, string>> = {
  lfo: 'Time',
  periodic: 'Pulse',
  envelope: 'Hit',
  audio_band: 'Sound',
  threshold: 'Sound peak',
  tempo: 'Tempo',
  beat: 'Beat',
  delay: 'Echo',
  math: 'Combine',
  macro: 'Your control',
};
