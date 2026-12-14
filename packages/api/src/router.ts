/*
 * The one router of the app. The laptop serves it over HTTP; the phone calls it in the page.
 * Every input and output is a schema from `@illumigoon/schemas`.
 */
import { initTRPC, TRPCError } from '@trpc/server';
import {
  addressInputSchema,
  applyInputSchema,
  autoUpdateInputSchema,
  findInputSchema,
  flashNewInputSchema,
  fragmentSchema,
  houseSchema,
  idInputSchema,
  idsInputSchema,
  importLookInputSchema,
  librarySchema,
  lockInputSchema,
  lookSchema,
  looksSchema,
  nightlyLockInputSchema,
  paletteSchema,
  placesInputSchema,
  presetSchema,
  provisionInputSchema,
  renameInputSchema,
  roomInputSchema,
  saveFragmentInputSchema,
  saveLookInputSchema,
  savePaletteInputSchema,
  savePresetInputSchema,
  saveSceneInputSchema,
  sceneSchema,
  scheduleInputSchema,
  scheduleRemoveInputSchema,
  settingsInputSchema,
  settingsSchema,
  soundInputSchema,
  soundLevelSchema,
  transitionInputSchema,
  valuesInputSchema,
  type HouseEvent,
  type SoundLevel,
} from '@illumigoon/schemas';
import { z } from 'zod';
import type { Fleet } from './fleet';
import { LibraryError, type LibraryService } from './library';
import * as writes from './light-writes';
import { eventStream } from './event-stream';

export type Context = {
  readonly fleet: Fleet;
  readonly library: LibraryService;
  readonly identity: string;
};

const t = initTRPC.context<Context>().create({ allowOutsideOfServer: true });

/** Turns the errors a person can act on into answers with a message the app can show. */
const procedure = t.procedure.use(async ({ next }) => {
  // tRPC does not throw out of `next`: the error of a procedure comes back in the result.
  const result = await next();
  if (result.ok) return result;
  const { cause } = result.error;
  if (cause instanceof writes.LightError) {
    throw new TRPCError({ code: cause.reason === 'locked' ? 'FORBIDDEN' : 'NOT_FOUND', message: cause.message });
  }
  if (cause instanceof LibraryError) throw new TRPCError({ code: 'BAD_REQUEST', message: cause.message });
  return result;
});

const nothing = z.void();

const house = t.router({
  get: procedure.output(houseSchema).query(({ ctx }) => ctx.fleet.house()),
  watch: procedure.output(z.custom<AsyncIterable<HouseEvent>>()).subscription(({ ctx, signal }) =>
    eventStream<HouseEvent>(signal, (push) => {
      push({ kind: 'house', house: ctx.fleet.house() });
      return ctx.fleet.subscribe(push);
    }),
  ),
});

const lights = t.router({
  change: procedure.input(applyInputSchema).output(nothing).mutation(({ ctx, input }) => {
    writes.applyChanges(ctx.fleet, ctx.identity, input.changes);
  }),
  setValues: procedure.input(valuesInputSchema).output(nothing).mutation(({ ctx, input }) => {
    writes.setValues(ctx.fleet, ctx.identity, input.ids, input.values);
  }),
  find: procedure.input(findInputSchema).output(nothing).mutation(({ ctx, input }) => {
    writes.findLights(ctx.fleet, input.ids, input.isOn);
  }),
  rename: procedure.input(renameInputSchema).output(nothing).mutation(({ ctx, input }) => {
    writes.renameLight(ctx.fleet, ctx.identity, input.id, input.name);
  }),
  setRoom: procedure.input(roomInputSchema).output(nothing).mutation(({ ctx, input }) => {
    writes.setRoom(ctx.fleet, ctx.identity, input.id, input.roomId);
  }),
  setPlaces: procedure.input(placesInputSchema).output(nothing).mutation(({ ctx, input }) => {
    writes.setPlaces(ctx.fleet, ctx.identity, input.places);
  }),
  setTransition: procedure.input(transitionInputSchema).output(nothing).mutation(({ ctx, input }) => {
    writes.setTransition(ctx.fleet, ctx.identity, input.ids, { id: input.id, ms: input.ms });
  }),
  setAutoUpdate: procedure.input(autoUpdateInputSchema).output(nothing).mutation(({ ctx, input }) => {
    writes.setAutoUpdate(ctx.fleet, ctx.identity, input.ids, input.isOn);
  }),
  update: procedure.input(idsInputSchema).output(nothing).mutation(({ ctx, input }) => {
    writes.updateLights(ctx.fleet, ctx.identity, input.ids);
  }),
  restart: procedure.input(idInputSchema).output(nothing).mutation(({ ctx, input }) => {
    writes.restartLight(ctx.fleet, ctx.identity, input.id);
  }),
  lock: procedure.input(lockInputSchema).output(nothing).mutation(async ({ ctx, input }) => {
    await writes.lockLights(ctx.fleet, ctx.identity, input);
  }),
  unlock: procedure.input(idsInputSchema).output(nothing).mutation(({ ctx, input }) => {
    writes.unlockLights(ctx.fleet, ctx.identity, input.ids);
  }),
  lockNightly: procedure.input(nightlyLockInputSchema).output(nothing).mutation(async ({ ctx, input }) => {
    await writes.setNightlyLock(ctx.fleet, ctx.identity, input);
  }),
  saveSchedule: procedure.input(scheduleInputSchema).output(nothing).mutation(async ({ ctx, input }) => {
    await ctx.library.backUpSchedules(writes.saveSchedule(ctx.fleet, ctx.identity, input.ids, input.entry));
  }),
  removeSchedule: procedure.input(scheduleRemoveInputSchema).output(nothing).mutation(async ({ ctx, input }) => {
    await ctx.library.backUpSchedules(writes.removeSchedule(ctx.fleet, ctx.identity, input.ids, input.entryId));
  }),
  search: procedure.output(nothing).mutation(({ ctx }) => {
    ctx.fleet.search();
  }),
  addByAddress: procedure.input(addressInputSchema).output(nothing).mutation(({ ctx, input }) => {
    ctx.fleet.connect({ address: input.address, name: '', id: '' });
  }),
  forget: procedure.input(idInputSchema).output(nothing).mutation(({ ctx, input }) => {
    ctx.fleet.forget(input.id);
  }),
  flashNew: procedure.input(flashNewInputSchema).output(nothing).mutation(({ ctx, input }) => {
    writes.flashNewLight(ctx.fleet, input.relayId, input.mac, input.isOn);
  }),
  provision: procedure.input(provisionInputSchema).output(nothing).mutation(({ ctx, input }) => {
    writes.provisionLight(ctx.fleet, input);
  }),
  sound: procedure
    .input(soundInputSchema)
    .output(z.custom<AsyncIterable<SoundLevel>>())
    .subscription(({ ctx, input, signal }) =>
      eventStream<SoundLevel>(signal, (push) =>
        ctx.fleet.listenSound(input.lightId, (level) => {
          push(soundLevelSchema.parse({ lightId: input.lightId, level }));
        }),
      ),
    ),
});

const library = t.router({
  get: procedure.output(librarySchema).query(({ ctx }) => ctx.library.get()),
  saveLook: procedure.input(saveLookInputSchema).output(lookSchema).mutation(({ ctx, input }) => ctx.library.saveLook(input)),
  importLook: procedure
    .input(importLookInputSchema)
    .output(lookSchema)
    .mutation(({ ctx, input }) => ctx.library.importLook(input.fileName, input.text)),
  fetchPublished: procedure.output(looksSchema).mutation(async ({ ctx }) => [...(await ctx.library.fetchPublished())]),
  deleteLook: procedure.input(idInputSchema).output(nothing).mutation(({ ctx, input }) => ctx.library.remove('looks', input.id)),
  savePalette: procedure
    .input(savePaletteInputSchema)
    .output(paletteSchema)
    .mutation(({ ctx, input }) => ctx.library.savePalette(input.name, input.colours)),
  deletePalette: procedure.input(idInputSchema).output(nothing).mutation(({ ctx, input }) => ctx.library.remove('palettes', input.id)),
  saveScene: procedure.input(saveSceneInputSchema).output(sceneSchema).mutation(({ ctx, input }) => ctx.library.saveScene(input)),
  deleteScene: procedure.input(idInputSchema).output(nothing).mutation(({ ctx, input }) => ctx.library.remove('scenes', input.id)),
  savePreset: procedure.input(savePresetInputSchema).output(presetSchema).mutation(({ ctx, input }) => ctx.library.savePreset(input)),
  deletePreset: procedure.input(idInputSchema).output(nothing).mutation(({ ctx, input }) => ctx.library.remove('presets', input.id)),
  saveFragment: procedure
    .input(saveFragmentInputSchema)
    .output(fragmentSchema)
    .mutation(({ ctx, input }) => ctx.library.saveFragment(input.document)),
  deleteFragment: procedure.input(idInputSchema).output(nothing).mutation(({ ctx, input }) => ctx.library.remove('fragments', input.id)),
});

const settings = t.router({
  get: procedure.output(settingsSchema).query(({ ctx }) => ctx.library.settings()),
  update: procedure.input(settingsInputSchema).output(settingsSchema).mutation(({ ctx, input }) => ctx.library.updateSettings(input)),
});

export const appRouter = t.router({ house, lights, library, settings });
export type AppRouter = typeof appRouter;
