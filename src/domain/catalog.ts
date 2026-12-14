/*
 * GENERATED from the firmware's include/lighting/registry/catalog_rom.h (catalog hash 3_160_481_149).
 * It is the whole catalog of the firmware, also the parts the app does not use yet. Do not change it by hand.
 */

export type CatalogParameter = {
  readonly key: string;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly initial: number;
  readonly unit?: string;
  readonly options?: readonly string[];
  /** The firmware does not let a mover drive it. */
  readonly fixed?: boolean;
};

export type CatalogNode = { readonly id: string; readonly name: string; readonly params: readonly CatalogParameter[] };

export const CATALOG_HASH = 3_160_481_149;

export const EMITTER_NODES: readonly CatalogNode[] = [
  {
    id: 'line',
    name: 'Line',
    params: [
      {
        key: 'centre',
        label: 'Centre',
        min: 0,
        max: 1,
        initial: 0.5,
        unit: 'strip'
      },
      {
        key: 'length',
        label: 'Length',
        min: 0,
        max: 1,
        initial: 0.2,
        unit: 'strip'
      },
      {
        key: 'softness',
        label: 'Softness',
        min: 0,
        max: 0.5,
        initial: 0,
        unit: 'strip'
      }
    ]
  },
  {
    id: 'block',
    name: 'Block',
    params: [
      {
        key: 'level',
        label: 'Fill Level',
        min: 0,
        max: 1,
        initial: 0.5,
        unit: 'strip'
      },
      {
        key: 'softness',
        label: 'Softness',
        min: 0,
        max: 1,
        initial: 0,
        unit: 'strip'
      }
    ]
  },
  {
    id: 'wave',
    name: 'Wave',
    params: [
      {
        key: 'freq',
        label: 'Frequency',
        min: 0,
        max: 40,
        initial: 3,
        unit: 'cyc'
      },
      {
        key: 'phase',
        label: 'Phase',
        min: 0,
        max: 1,
        initial: 0,
        unit: 'turns'
      }
    ]
  },
  {
    id: 'perlin',
    name: 'Perlin',
    params: [
      {
        key: 'scale',
        label: 'Scale',
        min: 0.01,
        max: 200,
        initial: 2,
        unit: 'cyc'
      },
      {
        key: 'evolve',
        label: 'Evolve',
        min: 0,
        max: 5,
        initial: 0.2,
        unit: '/s'
      },
      {
        key: 'time',
        label: 'Time',
        min: -1_000_000,
        max: 1_000_000,
        initial: 0
      },
      {
        key: 'offset',
        label: 'Drift',
        min: -1_000_000,
        max: 1_000_000,
        initial: 0,
        unit: 'strip'
      }
    ]
  },
  {
    id: 'spawner',
    name: 'Spawner',
    params: [
      {
        key: 'origin',
        label: 'Origin',
        min: 0,
        max: 1,
        initial: 0,
        unit: 'strip'
      },
      {
        key: 'velocity',
        label: 'Launch Speed',
        min: -4,
        max: 4,
        initial: 0.35,
        unit: 'strip/s'
      },
      {
        key: 'acceleration',
        label: 'Acceleration',
        min: -8,
        max: 8,
        initial: 0.6,
        unit: 'strip/s²'
      },
      {
        key: 'drag',
        label: 'Drag',
        min: 0,
        max: 8,
        initial: 0,
        unit: '/s'
      },
      {
        key: 'length',
        label: 'Length',
        min: 0,
        max: 0.5,
        initial: 0.06,
        unit: 'strip'
      },
      {
        key: 'softness',
        label: 'Softness',
        min: 0,
        max: 0.3,
        initial: 0.03,
        unit: 'strip'
      },
      {
        key: 'lifetime',
        label: 'Lifetime',
        min: 0,
        max: 20,
        initial: 0,
        unit: 's'
      },
      {
        key: 'fadeOut',
        label: 'Fade',
        min: 0,
        max: 1,
        initial: 0.25
      },
      {
        key: 'speedRef',
        label: 'Colour Speed',
        min: 0.1,
        max: 8,
        initial: 2,
        unit: 'strip/s'
      },
      {
        key: 'maxAlive',
        label: 'Max Alive',
        min: 1,
        max: 64,
        initial: 24
      }
    ]
  },
  {
    id: 'particles',
    name: 'Particles',
    params: [
      {
        key: 'origin',
        label: 'Origin',
        min: 0,
        max: 1,
        initial: 0.5,
        unit: 'strip'
      },
      {
        key: 'spread',
        label: 'Spread',
        min: 0,
        max: 1,
        initial: 0,
        unit: 'strip'
      },
      {
        key: 'count',
        label: 'Count',
        min: 0,
        max: 32,
        initial: 12
      },
      {
        key: 'rate',
        label: 'Rate',
        min: 0,
        max: 240,
        initial: 0,
        unit: '/s'
      },
      {
        key: 'speed',
        label: 'Speed',
        min: -4,
        max: 4,
        initial: 0,
        unit: 'strip/s'
      },
      {
        key: 'speedVary',
        label: 'Speed Vary',
        min: 0,
        max: 4,
        initial: 1.2,
        unit: 'strip/s'
      },
      {
        key: 'acceleration',
        label: 'Gravity',
        min: -8,
        max: 8,
        initial: -0.6,
        unit: 'strip/s²'
      },
      {
        key: 'drag',
        label: 'Drag',
        min: 0,
        max: 8,
        initial: 1.5,
        unit: '/s'
      },
      {
        key: 'bounce',
        label: 'Bounce',
        min: 0,
        max: 1,
        initial: 0
      },
      {
        key: 'size',
        label: 'Size',
        min: 0,
        max: 0.2,
        initial: 0.012,
        unit: 'strip'
      },
      {
        key: 'sizeVary',
        label: 'Size Vary',
        min: 0,
        max: 1,
        initial: 0.5
      },
      {
        key: 'softness',
        label: 'Softness',
        min: 0,
        max: 1,
        initial: 0.6
      },
      {
        key: 'lifetime',
        label: 'Lifetime',
        min: 0.05,
        max: 12,
        initial: 1.2,
        unit: 's'
      },
      {
        key: 'lifeVary',
        label: 'Life Vary',
        min: 0,
        max: 1,
        initial: 0.5
      },
      {
        key: 'fade',
        label: 'Fade',
        min: 0,
        max: 1,
        initial: 0.7
      },
      {
        key: 'speedRef',
        label: 'Colour Speed',
        min: 0.1,
        max: 8,
        initial: 2,
        unit: 'strip/s'
      },
      {
        key: 'maxAlive',
        label: 'Max Alive',
        min: 1,
        max: 160,
        initial: 96
      }
    ]
  },
  {
    id: 'bodies',
    name: 'Bodies',
    params: [
      {
        key: 'count',
        label: 'Count',
        min: 1,
        max: 16,
        initial: 5
      },
      {
        key: 'origin',
        label: 'Origin',
        min: 0,
        max: 1,
        initial: 0.5,
        unit: 'strip'
      },
      {
        key: 'spread',
        label: 'Spread',
        min: 0,
        max: 1,
        initial: 0.8,
        unit: 'strip'
      },
      {
        key: 'size',
        label: 'Size',
        min: 0,
        max: 0.15,
        initial: 0.035,
        unit: 'strip'
      },
      {
        key: 'sizeVary',
        label: 'Size Vary',
        min: 0,
        max: 1,
        initial: 0
      },
      {
        key: 'softness',
        label: 'Softness',
        min: 0,
        max: 1,
        initial: 0.35
      },
      {
        key: 'gravity',
        label: 'Gravity',
        min: -8,
        max: 8,
        initial: -1.2,
        unit: 'strip/s²'
      },
      {
        key: 'drag',
        label: 'Drag',
        min: 0,
        max: 8,
        initial: 0.15,
        unit: '/s'
      },
      {
        key: 'bounce',
        label: 'Bounce',
        min: 0,
        max: 1,
        initial: 0.8
      },
      {
        key: 'collide',
        label: 'Collide',
        min: 0,
        max: 1,
        initial: 0.9
      },
      {
        key: 'kick',
        label: 'Kick',
        min: 0,
        max: 4,
        initial: 1.2,
        unit: 'strip/s'
      },
      {
        key: 'kickVary',
        label: 'Kick Vary',
        min: 0,
        max: 1,
        initial: 0.4
      },
      {
        key: 'speedRef',
        label: 'Colour Speed',
        min: 0.1,
        max: 8,
        initial: 2,
        unit: 'strip/s'
      }
    ]
  }
];

export const WARP_NODES: readonly CatalogNode[] = [
  {
    id: 'translate',
    name: 'Translate',
    params: [
      {
        key: 'offset',
        label: 'Offset',
        min: -1,
        max: 1,
        initial: 0,
        unit: 'strip'
      }
    ]
  },
  {
    id: 'mirror',
    name: 'Mirror',
    params: [
      {
        key: 'centre',
        label: 'Centre',
        min: 0,
        max: 1,
        initial: 0.5,
        unit: 'strip'
      }
    ]
  },
  {
    id: 'tile',
    name: 'Tile',
    params: [
      {
        key: 'count',
        label: 'Count',
        min: 1,
        max: 16,
        initial: 2
      }
    ]
  },
  {
    id: 'scale',
    name: 'Scale',
    params: [
      {
        key: 'zoom',
        label: 'Zoom',
        min: -8,
        max: 8,
        initial: 1,
        unit: '×'
      },
      {
        key: 'centre',
        label: 'Centre',
        min: 0,
        max: 1,
        initial: 0.5,
        unit: 'strip'
      }
    ]
  },
  {
    id: 'ripple',
    name: 'Ripple',
    params: [
      {
        key: 'amp',
        label: 'Amount',
        min: 0,
        max: 0.5,
        initial: 0.05,
        unit: 'strip'
      },
      {
        key: 'freq',
        label: 'Frequency',
        min: 0,
        max: 40,
        initial: 3,
        unit: 'cyc'
      },
      {
        key: 'phase',
        label: 'Phase',
        min: 0,
        max: 1,
        initial: 0,
        unit: 'turns'
      }
    ]
  },
  {
    id: 'pinch',
    name: 'Pinch',
    params: [
      {
        key: 'centre',
        label: 'Centre',
        min: 0,
        max: 1,
        initial: 0.5,
        unit: 'strip'
      },
      {
        key: 'amount',
        label: 'Amount',
        min: -1,
        max: 1,
        initial: 0
      }
    ]
  },
  {
    id: 'wipe',
    name: 'Wipe',
    params: [
      {
        key: 'at',
        label: 'Edge',
        min: 0,
        max: 1,
        initial: 1,
        unit: 'strip'
      },
      {
        key: 'soft',
        label: 'Soft',
        min: 0,
        max: 1,
        initial: 0.05,
        unit: 'strip'
      }
    ]
  },
  {
    id: 'window',
    name: 'Window',
    params: [
      {
        key: 'from',
        label: 'From',
        min: 0,
        max: 1,
        initial: 0.25,
        unit: 'strip'
      },
      {
        key: 'to',
        label: 'To',
        min: 0,
        max: 1,
        initial: 0.75,
        unit: 'strip'
      },
      {
        key: 'soft',
        label: 'Soft',
        min: 0,
        max: 1,
        initial: 0.02,
        unit: 'strip'
      }
    ]
  },
  {
    id: 'dissolve',
    name: 'Dissolve',
    params: [
      {
        key: 'progress',
        label: 'Amount',
        min: 0,
        max: 1,
        initial: 1
      },
      {
        key: 'cells',
        label: 'Cells',
        min: 1,
        max: 512,
        initial: 64
      },
      {
        key: 'seed',
        label: 'Seed',
        min: 0,
        max: 64,
        initial: 0
      }
    ]
  },
  {
    id: 'comb',
    name: 'Comb',
    params: [
      {
        key: 'count',
        label: 'Count',
        min: 1,
        max: 32,
        initial: 4
      },
      {
        key: 'duty',
        label: 'Duty',
        min: 0,
        max: 1,
        initial: 0.5
      },
      {
        key: 'soft',
        label: 'Soft',
        min: 0,
        max: 1,
        initial: 0
      }
    ]
  },
  {
    id: 'hue',
    name: 'Hue',
    params: [
      {
        key: 'shift',
        label: 'Shift',
        min: -1,
        max: 1,
        initial: 0,
        unit: 'turns'
      },
      {
        key: 'spread',
        label: 'Spread',
        min: -4,
        max: 4,
        initial: 0,
        unit: 'turns'
      }
    ]
  },
  {
    id: 'saturation',
    name: 'Saturation',
    params: [
      {
        key: 'amount',
        label: 'Amount',
        min: 0,
        max: 2,
        initial: 1,
        unit: '×'
      }
    ]
  },
  {
    id: 'invert',
    name: 'Invert',
    params: [
      {
        key: 'amount',
        label: 'Amount',
        min: 0,
        max: 1,
        initial: 1
      }
    ]
  },
  {
    id: 'posterize',
    name: 'Posterize',
    params: [
      {
        key: 'levels',
        label: 'Levels',
        min: 2,
        max: 16,
        initial: 4
      },
      {
        key: 'soft',
        label: 'Soft',
        min: 0,
        max: 1,
        initial: 0
      }
    ]
  },
  {
    id: 'duotone',
    name: 'Duotone',
    params: [
      {
        key: 'shadow',
        label: 'Shadow',
        min: 0,
        max: 1,
        initial: 0.66,
        unit: 'turns'
      },
      {
        key: 'light',
        label: 'Light',
        min: 0,
        max: 1,
        initial: 0.08,
        unit: 'turns'
      },
      {
        key: 'balance',
        label: 'Balance',
        min: 0,
        max: 1,
        initial: 0.5
      },
      {
        key: 'soft',
        label: 'Soft',
        min: 0,
        max: 1,
        initial: 1
      },
      {
        key: 'amount',
        label: 'Amount',
        min: 0,
        max: 1,
        initial: 1
      }
    ]
  },
  {
    id: 'blur',
    name: 'Blur',
    params: [
      {
        key: 'radius',
        label: 'Radius',
        min: 0,
        max: 0.5,
        initial: 0.05,
        unit: 'strip'
      }
    ]
  },
  {
    id: 'fade',
    name: 'Fade',
    params: [
      {
        key: 'attack',
        label: 'Attack',
        min: 0,
        max: 8,
        initial: 0,
        unit: 's'
      },
      {
        key: 'release',
        label: 'Release',
        min: 0,
        max: 8,
        initial: 0.5,
        unit: 's'
      },
      {
        key: 'cells',
        label: 'Grain',
        min: 16,
        max: 256,
        initial: 128
      }
    ]
  }
];

export const COLOUR_NODES: readonly CatalogNode[] = [
  {
    id: 'colour',
    name: 'Colour',
    params: [
      {
        key: 'paletteOffset',
        label: 'Palette Offset',
        min: 0,
        max: 1,
        initial: 0,
        unit: 'turns'
      },
      {
        key: 'paletteSpan',
        label: 'Palette Span',
        min: 0,
        max: 4,
        initial: 1,
        unit: '×'
      },
      {
        key: 'indexBias',
        label: 'Index Shift',
        min: -1,
        max: 1,
        initial: 0
      }
    ]
  },
  {
    id: 'palette',
    name: 'Palette',
    params: [
      {
        key: 'hueShift',
        label: 'Hue',
        min: -1,
        max: 1,
        initial: 0,
        unit: 'turns'
      },
      {
        key: 'saturation',
        label: 'Saturation',
        min: 0,
        max: 2,
        initial: 1,
        unit: '×'
      },
      {
        key: 'value',
        label: 'Value',
        min: 0,
        max: 2,
        initial: 1,
        unit: '×'
      }
    ]
  }
];

export const MODULATOR_NODES: readonly CatalogNode[] = [
  {
    id: 'lfo',
    name: 'LFO',
    params: [
      {
        key: 'rate',
        label: 'Rate',
        min: 0,
        max: 40,
        initial: 1,
        unit: 'Hz'
      },
      {
        key: 'phase',
        label: 'Phase',
        min: 0,
        max: 1,
        initial: 0,
        unit: 'turns'
      },
      {
        key: 'duty',
        label: 'Duty Cycle',
        min: 0,
        max: 1,
        initial: 0.5
      },
      {
        key: 'noise',
        label: 'Noise',
        min: 0,
        max: 1,
        initial: 0
      },
      {
        key: 'noiseRate',
        label: 'Noise Rate',
        min: 0,
        max: 40,
        initial: 2,
        unit: 'Hz'
      },
      {
        key: 'slew',
        label: 'Slew',
        min: 0,
        max: 2,
        initial: 0,
        unit: 's'
      }
    ]
  },
  {
    id: 'envelope',
    name: 'Envelope',
    params: [
      {
        key: 'attack',
        label: 'Attack',
        min: 0,
        max: 8,
        initial: 0.01,
        unit: 's'
      },
      {
        key: 'decay',
        label: 'Decay',
        min: 0,
        max: 8,
        initial: 0.25,
        unit: 's'
      },
      {
        key: 'slew',
        label: 'Slew',
        min: 0,
        max: 2,
        initial: 0,
        unit: 's'
      }
    ]
  },
  {
    id: 'audio_band',
    name: 'Audio Band',
    params: [
      {
        key: 'lo',
        label: 'Band Low',
        min: 1,
        max: 512,
        initial: 1,
        unit: 'bin'
      },
      {
        key: 'hi',
        label: 'Band High',
        min: 1,
        max: 512,
        initial: 7,
        unit: 'bin'
      },
      {
        key: 'sensitivity',
        label: 'Sensitivity',
        min: 0.1,
        max: 30,
        initial: 1.5,
        unit: '×'
      },
      {
        key: 'threshold',
        label: 'Threshold',
        min: 0,
        max: 1,
        initial: 0
      },
      {
        key: 'squelch',
        label: 'Squelch',
        min: 0,
        max: 1,
        initial: 0.05
      },
      {
        key: 'smoothing',
        label: 'Smoothing',
        min: 0,
        max: 2,
        initial: 0.02,
        unit: 's'
      },
      {
        key: 'agcRelease',
        label: 'Auto-Gain Release',
        min: 0.1,
        max: 20,
        initial: 4,
        unit: 's'
      },
      {
        key: 'slew',
        label: 'Slew',
        min: 0,
        max: 2,
        initial: 0,
        unit: 's'
      }
    ]
  },
  {
    id: 'periodic',
    name: 'Periodic',
    params: [
      {
        key: 'period',
        label: 'Period',
        min: 0.01,
        max: 60,
        initial: 1,
        unit: 's'
      },
      {
        key: 'slew',
        label: 'Slew',
        min: 0,
        max: 2,
        initial: 0,
        unit: 's'
      }
    ]
  },
  {
    id: 'threshold',
    name: 'Threshold',
    params: [
      {
        key: 'level',
        label: 'Trip Level',
        min: 0,
        max: 1,
        initial: 0.5
      },
      {
        key: 'hysteresis',
        label: 'Hysteresis',
        min: 0,
        max: 1,
        initial: 0.1
      },
      {
        key: 'slew',
        label: 'Slew',
        min: 0,
        max: 2,
        initial: 0,
        unit: 's'
      }
    ]
  },
  {
    id: 'macro',
    name: 'Macro',
    params: [
      {
        key: 'knob',
        label: 'Value',
        min: 0,
        max: 1,
        initial: 0
      },
      {
        key: 'slew',
        label: 'Slew',
        min: 0,
        max: 2,
        initial: 0,
        unit: 's'
      }
    ]
  },
  {
    id: 'math',
    name: 'Math',
    params: [
      {
        key: 'hysteresis',
        label: 'Hysteresis',
        min: 0,
        max: 1,
        initial: 0.05
      },
      {
        key: 'slew',
        label: 'Slew',
        min: 0,
        max: 2,
        initial: 0,
        unit: 's'
      }
    ]
  },
  {
    id: 'delay',
    name: 'Delay',
    params: [
      {
        key: 'time',
        label: 'Time',
        min: 0,
        max: 8,
        initial: 0.3,
        unit: 's'
      },
      {
        key: 'slew',
        label: 'Slew',
        min: 0,
        max: 2,
        initial: 0,
        unit: 's'
      }
    ]
  },
  {
    id: 'tempo',
    name: 'Tempo',
    params: [
      {
        key: 'slow',
        label: 'Slow BPM',
        min: 40,
        max: 240,
        initial: 70,
        unit: 'BPM'
      },
      {
        key: 'fast',
        label: 'Fast BPM',
        min: 40,
        max: 240,
        initial: 170,
        unit: 'BPM'
      },
      {
        key: 'smoothing',
        label: 'Smoothing',
        min: 0,
        max: 20,
        initial: 4,
        unit: 's'
      },
      {
        key: 'sensitivity',
        label: 'Sensitivity',
        min: 0.25,
        max: 16,
        initial: 1,
        unit: '×'
      },
      {
        key: 'threshold',
        label: 'Threshold',
        min: 0,
        max: 0.02,
        initial: 0.002
      },
      {
        key: 'hold',
        label: 'Hold',
        min: 1,
        max: 16,
        initial: 4,
        unit: 'beats'
      },
      {
        key: 'slew',
        label: 'Slew',
        min: 0,
        max: 2,
        initial: 0,
        unit: 's'
      }
    ]
  },
  {
    id: 'beat',
    name: 'Beat',
    params: [
      {
        key: 'decay',
        label: 'Decay',
        min: 0.05,
        max: 1,
        initial: 0.5
      },
      {
        key: 'nudge',
        label: 'Nudge',
        min: -150,
        max: 150,
        initial: 0,
        unit: 'ms'
      },
      {
        key: 'sensitivity',
        label: 'Sensitivity',
        min: 0.25,
        max: 16,
        initial: 1,
        unit: '×'
      },
      {
        key: 'threshold',
        label: 'Threshold',
        min: 0,
        max: 0.02,
        initial: 0.002
      },
      {
        key: 'hold',
        label: 'Hold',
        min: 1,
        max: 16,
        initial: 4,
        unit: 'beats'
      },
      {
        key: 'slew',
        label: 'Slew',
        min: 0,
        max: 2,
        initial: 0,
        unit: 's'
      }
    ]
  }
];
