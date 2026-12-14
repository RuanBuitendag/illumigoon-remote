/*
 * What a light sends and takes over its WebSocket. The firmware's docs/MESSAGING_SPEC.md is the
 * reference. Objects are loose: a light may send fields a newer firmware added.
 */
import { z } from 'zod';

export const rgbSchema = z.object({
  r: z.number().min(0).max(255),
  g: z.number().min(0).max(255),
  b: z.number().min(0).max(255),
});
export type Rgb = z.infer<typeof rgbSchema>;

/** One control of a look: a manifest parameter, or one entry of a patch's `surface`. */
export const parameterSchema = z.looseObject({
  key: z.string(),
  label: z.string().optional(),
  type: z.string(),
  min: z.number().optional(),
  max: z.number().optional(),
  step: z.number().optional(),
  unit: z.string().optional(),
  options: z.array(z.string()).optional(),
  group: z.string().optional(),
  default: z.unknown().optional(),
  target: z.string().optional(),
});
export type Parameter = z.infer<typeof parameterSchema>;
/** The controls of a patch, as the `surface` of its params. */
export const surfaceSchema = z.array(parameterSchema);

export const manifestSchema = z.looseObject({
  id: z.string(),
  name: z.string(),
  parameters: z.array(parameterSchema).default([]),
});
export type Manifest = z.infer<typeof manifestSchema>;

export const animationSchema = z.object({
  type: z.string(),
  params: z.record(z.string(), z.unknown()).default({}),
  values: z.record(z.string(), z.unknown()).optional(),
});
export type Animation = z.infer<typeof animationSchema>;

export const transitionSchema = z.looseObject({ id: z.string(), name: z.string() });
export type Transition = z.infer<typeof transitionSchema>;

export const lockScheduleSchema = z.looseObject({
  start: z.number(),
  end: z.number(),
  owner: z.string().optional(),
  enabled: z.boolean().optional(),
});
export type LockSchedule = z.infer<typeof lockScheduleSchema>;

export const heartbeatSchema = z.looseObject({
  device_name: z.string().optional(),
  room_id: z.string().optional(),
  /** The place of the light in its room, from 0. A light runs `room_slot / room_count` of a cycle behind slot 0. */
  room_slot: z.number().optional(),
  room_count: z.number().optional(),
  is_on: z.boolean(),
  brightness: z.number(),
  is_master: z.boolean().optional(),
  firmware_version: z.string().optional(),
  ota_tag: z.string().optional(),
  ota_auto: z.boolean().optional(),
  state_hash: z.number().optional(),
  vh: z.number().optional(),
  patch: z.string().optional(),
  pv: z.number().optional(),
  locked_by: z.string().optional(),
  lock_until: z.number().optional(),
  lock_nonce: z.string().optional(),
  lock_sched: lockScheduleSchema.optional(),
  light_sched_hash: z.number().optional(),
  utc: z.number().optional(),
  heap: z.number().optional(),
});
export type Heartbeat = z.infer<typeof heartbeatSchema>;

export const deviceInfoSchema = z.looseObject({
  device_id: z.string(),
  firmware_version: z.string().optional(),
  catalog_hash: z.number().optional(),
  /** The same for every light with the same built-in looks. */
  schema_hash: z.number().optional(),
  defaultTransition: z.string().optional(),
  defaultTransitionMs: z.number().optional(),
});
export type DeviceInfo = z.infer<typeof deviceInfoSchema>;

export const lightStateSchema = z.looseObject({
  is_on: z.boolean().optional(),
  brightness: z.number().optional(),
  animation: animationSchema.nullable().optional(),
});
export type LightState = z.infer<typeof lightStateSchema>;

export const manifestsResponseSchema = z.looseObject({
  manifests: z.array(manifestSchema).default([]),
  transitions: z.array(transitionSchema).optional(),
  defaultTransition: z.string().optional(),
  defaultTransitionMs: z.number().optional(),
});

export const transitionsResponseSchema = z.looseObject({ transitions: z.array(transitionSchema).default([]) });

/** What a schedule or a scene changes on one light. */
export const stateChangeSchema = z.object({
  is_on: z.boolean().optional(),
  brightness: z.number().optional(),
  animation: animationSchema.optional(),
});
export type StateChange = z.infer<typeof stateChangeSchema>;

/**
 * `at` and `until` are minutes after local midnight. `at_utc` is a one-off, and a light refuses it
 * together with `days`, `until` or `then`. `days` is a bit for each day, Sunday is bit 0.
 */
export const scheduleEntrySchema = z.object({
  id: z.string(),
  at: z.number().optional(),
  at_utc: z.number().optional(),
  days: z.number().optional(),
  until: z.number().optional(),
  state: stateChangeSchema,
  then: stateChangeSchema.optional(),
  enabled: z.boolean().optional(),
  owner: z.string().optional(),
});
export type ScheduleEntry = z.infer<typeof scheduleEntrySchema>;

export const scheduleResponseSchema = z.looseObject({ entries: z.array(scheduleEntrySchema).default([]) });

export const refusedSchema = z.looseObject({
  reason: z.string().optional(),
  need: z.number().optional(),
  free_heap: z.number().optional(),
});

export const audioLevelSchema = z.looseObject({ level: z.number().optional() });

export const configValueSchema = z.looseObject({ key: z.string(), value: z.unknown() });

/** The frame round every message. `source` is the MAC of the light that sent it. */
export const envelopeSchema = z.looseObject({
  type: z.string(),
  source: z.string().optional(),
  target: z.string().optional(),
  payload: z.unknown().optional(),
});
export type Envelope = z.infer<typeof envelopeSchema>;

/** A frame the app sends. */
export const outboundSchema = z.object({
  type: z.string(),
  version: z.literal(1),
  payloadVersion: z.literal(1),
  id: z.number(),
  source: z.string(),
  target: z.string(),
  payload: z.unknown(),
});
export type Outbound = z.infer<typeof outboundSchema>;

/** The fields of the commands the app sends to a light. A light reads the ones that its command names. */
export const commandPayloadSchema = z
  .object({
    enable: z.boolean(),
    enabled: z.boolean(),
    start: z.number(),
    end: z.number(),
    until: z.number(),
    key: z.string(),
    auth: z.string(),
    params: z.record(z.string(), z.unknown()),
    id: z.string(),
    ms: z.number(),
    name: z.string(),
    room_id: z.string(),
    ota_auto: z.boolean(),
    room_slot: z.number(),
    room_count: z.number(),
    unprovisioned_mac: z.string(),
    device_name: z.string(),
  })
  .partial();
export type CommandPayload = z.infer<typeof commandPayloadSchema>;
