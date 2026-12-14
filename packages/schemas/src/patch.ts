/*
 * A patch document: the look a patch light builds from layers, movers (modulators) and links
 * (matrix rows). The firmware owns the node vocabulary, so node settings stay open records.
 */
import { z } from 'zod';
import { parameterSchema } from './wire';

const numbersSchema = z.record(z.string(), z.unknown());

export const paletteNodeSchema = z.looseObject({
  entries: z.array(z.string()).default([]),
  params: numbersSchema.optional(),
});

export const colourNodeSchema = z.looseObject({
  index: z.string().optional(),
  params: numbersSchema.optional(),
  palette: paletteNodeSchema.optional(),
  bypass: z.boolean().optional(),
});

export const emitterNodeSchema = z.looseObject({
  type: z.string(),
  params: numbersSchema.default({}),
});

export const warpNodeSchema = z.looseObject({
  type: z.string(),
  params: numbersSchema.default({}),
  bypass: z.boolean().optional(),
});
export type WarpNode = z.infer<typeof warpNodeSchema>;

export const layerSchema = z.looseObject({
  emitter: emitterNodeSchema,
  colour: colourNodeSchema.optional(),
  warps: z.array(warpNodeSchema).optional(),
  blend: z.string().optional(),
  opacity: z.number().optional(),
  order: z.number().optional(),
  mute: z.boolean().optional(),
  solo: z.boolean().optional(),
});
export type Layer = z.infer<typeof layerSchema>;

export const modulatorSchema = z.looseObject({
  type: z.string(),
  wave: z.string().optional(),
  name: z.string().optional(),
  label: z.string().optional(),
  params: numbersSchema.default({}),
  bypass: z.boolean().optional(),
});
export type Modulator = z.infer<typeof modulatorSchema>;

export const matrixRowSchema = z.looseObject({
  /** The slot of a mover, or the name of one. */
  src: z.union([z.number(), z.string()]),
  dst: z.string(),
  depth: z.number().default(0),
  bipolar: z.boolean().optional(),
  bypass: z.boolean().optional(),
});
export type MatrixRow = z.infer<typeof matrixRowSchema>;

/** The layers, the movers and the links between them. A look and a saved part both hold these. */
const partsShape = {
  layers: z.record(z.string(), layerSchema).default({}),
  modulators: z.record(z.string(), modulatorSchema).default({}),
  matrix: z.array(matrixRowSchema).default([]),
};

export const patchDocumentSchema = z.looseObject({
  name: z.string().optional(),
  notes: z.string().optional(),
  ...partsShape,
  global: z.looseObject({ opacity: z.number().optional(), speed: z.number().optional() }).optional(),
  surface: z.array(parameterSchema).optional(),
});
export type PatchDocument = z.infer<typeof patchDocumentSchema>;

/** A saved layer with the movers that drive it. `fragment` says what kind of part it is. */
export const fragmentDocumentSchema = z.looseObject({
  fragment: z.string().default('layer'),
  name: z.string(),
  notes: z.string().optional(),
  ...partsShape,
});
export type FragmentDocument = z.infer<typeof fragmentDocumentSchema>;

/** The limits of the firmware, from `light_limits_res`. A light stores a look only up to `saveBytes`. */
export const PATCH_LIMITS = { layers: 8, warps: 8, modulators: 16, rows: 32, controls: 16, saveBytes: 3800 } as const;
