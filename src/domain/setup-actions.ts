/* The house itself: names, rooms, order, fades, software, and lights that come and go. */
import type { House, NewLight, Settings, SettingsChange } from '@illumigoon/schemas';
import { showNotice } from './notice';
import type { LightView } from './house-view';
import { optimistic, withLight, withSettings } from './optimistic';
import { patternOfLights, placesOf, type Pattern } from './room-pattern';
import { idsOf } from './target';
import { refreshLibrary, type Tools } from './tools';

/** Moves what the household keeps under one room name to another. */
function renamed<Value>(record: Readonly<Record<string, Value>>, from: string, to: string): Record<string, Value> {
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [key === from ? to : key, value]));
}

export function setupActions(tools: Tools) {
  const { trpc, queryClient, run, view } = tools;
  const houseKey = trpc.house.get.queryKey();
  const settingsKey = trpc.settings.get.queryKey();
  const settings = () => queryClient.getQueryData<Settings>(settingsKey);
  const inRoom = (roomId: string) => (view()?.lights ?? []).filter((light) => light.roomId === roomId);

  const update = (change: SettingsChange) =>
    run(trpc.settings.update.mutationOptions(optimistic<Settings, SettingsChange>(queryClient, settingsKey, withSettings)), change);

  const setRoom = (id: string, roomId: string) => {
    type Input = { id: string; roomId: string };
    const options = trpc.lights.setRoom.mutationOptions(
      optimistic<House, Input>(queryClient, houseKey, (house, input) => withLight(house, input.id, { roomId: input.roomId })),
    );
    return run(options, { id, roomId });
  };

  /** Deals the places of a pattern to the lights in the given order. A light that does not answer keeps its place. */
  const setPattern = (lights: readonly LightView[], pattern: Pattern) => {
    const places = placesOf(pattern, lights.length)
      .map((place, index) => ({ ...place, light: lights[index] }))
      .filter(({ light }) => light?.answering === true)
      .map(({ slot, count, light }) => ({ id: light?.id ?? '', slot, count }));
    if (places.length === 0) return;
    type Input = { places: typeof places };
    const options = trpc.lights.setPlaces.mutationOptions(
      optimistic<House, Input>(queryClient, houseKey, (house, input) => {
        let next = house;
        for (const { id, slot, count } of input.places) next = withLight(next, id, { place: { slot, count } });
        return next;
      }),
    );
    void run(options, { places });
  };

  const moveScenes = (from: string, to: string) => {
    for (const { scene } of view()?.scenes ?? []) {
      if (scene.roomId !== from) continue;
      const lights = scene.lights.map((light) => ({ ...light, room: to }));
      void run(trpc.library.saveScene.mutationOptions(refreshLibrary(tools)), { ...scene, roomId: to, lights });
    }
  };

  return {
    renameLight: (id: string, name: string) => {
      type Input = { id: string; name: string };
      const options = trpc.lights.rename.mutationOptions(
        optimistic<House, Input>(queryClient, houseKey, (house, input) => withLight(house, input.id, { name: input.name })),
      );
      void run(options, { id, name });
    },
    moveLight: (id: string, roomId: string) => void setRoom(id, roomId),
    /** A room is the name its lights share, so a new name goes to each light and to what the household keeps. */
    renameRoom: (from: string, to: string) => {
      const kept = settings();
      const name = to.trim();
      if (!kept || name === '' || name === from) return;
      for (const light of inRoom(from)) void setRoom(light.id, name);
      moveScenes(from, name);
      void update({
        roomOrder: kept.roomOrder.map((id) => (id === from ? name : id)),
        lightOrders: renamed(kept.lightOrders, from, name),
        recentLooks: renamed(kept.recentLooks, from, name),
      });
    },
    addRoom: (name: string) => {
      const kept = settings();
      const known = view()?.allRooms.map((room) => room.id) ?? [];
      if (kept && name.trim() !== '' && !known.includes(name.trim())) void update({ roomOrder: [...known, name.trim()] });
    },
    removeRoom: (roomId: string) => {
      const kept = settings();
      if (kept && inRoom(roomId).length === 0) void update({ roomOrder: kept.roomOrder.filter((id) => id !== roomId) });
    },
    orderRooms: (roomIds: readonly string[]) => void update({ roomOrder: [...roomIds] }),
    /** A pattern follows the order of the lights, so a new order deals the places again. */
    orderLights: (roomId: string, lightIds: readonly string[]) => {
      const kept = settings();
      if (!kept) return;
      const lights = inRoom(roomId);
      const pattern = patternOfLights(lights);
      void update({ lightOrders: { ...kept.lightOrders, [roomId]: [...lightIds] } });
      const ordered = lightIds.flatMap((id) => lights.filter((light) => light.id === id));
      if (pattern && pattern.kind !== 'together') setPattern(ordered, pattern);
    },
    setPattern: (roomId: string, pattern: Pattern) => setPattern(inRoom(roomId), pattern),
    setTransition: (roomId: string, id: string, seconds: number) => {
      const ids = idsOf(inRoom(roomId).filter((light) => light.answering && light.light.transitions.length > 0));
      if (ids.length > 0) void run(trpc.lights.setTransition.mutationOptions(), { ids, id, ms: Math.round(seconds * 1000) });
    },
    setAutoUpdate: (isOn: boolean) => {
      const ids = idsOf((view()?.lights ?? []).filter((light) => light.answering));
      if (ids.length > 0) void run(trpc.lights.setAutoUpdate.mutationOptions(), { ids, isOn });
    },
    updateLights: (ids: readonly string[]) => {
      if (ids.length === 0) return;
      void run(trpc.lights.update.mutationOptions(), { ids: [...ids] });
      showNotice(ids.length === 1 ? 'The light gets its new version' : `${ids.length} lights get their new version`);
    },
    restart: (id: string) => void run(trpc.lights.restart.mutationOptions(), { id }),
    forget: (id: string) => void run(trpc.lights.forget.mutationOptions(), { id }),
    search: () => void run(trpc.lights.search.mutationOptions(), undefined),
    flashNew: (light: NewLight, isOn: boolean) => void run(trpc.lights.flashNew.mutationOptions(), { ...light, isOn }),
    provision: (light: NewLight, name: string, roomId: string) =>
      void run(trpc.lights.provision.mutationOptions(), { ...light, name, roomId }),
    /** For a light the search does not find. The household keeps the address, so the light is there next time. */
    addByAddress: (address: string) => {
      const kept = settings();
      void run(trpc.lights.addByAddress.mutationOptions(), { address });
      if (kept && !kept.lightAddresses.includes(address)) void update({ lightAddresses: [...kept.lightAddresses, address] });
    },
  };
}
