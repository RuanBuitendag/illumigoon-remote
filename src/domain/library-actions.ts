/* What the household keeps: looks, palettes, scenes, presets and parts of looks. */
import type { Animation, FragmentDocument, Library } from '@illumigoon/schemas';
import { pickFile, sendFile } from './files';
import type { SceneView } from './house-view';
import type { LookView, PresetView } from './look-view';
import { showNotice } from './notice';
import { optimistic, withoutItem } from './optimistic';
import { lightsOfTarget, type Target } from './target';
import { refreshLibrary, type Tools } from './tools';

type Folder = Parameters<typeof withoutItem>[1];

export function libraryActions(tools: Tools) {
  const { trpc, queryClient, run, view } = tools;
  const refresh = refreshLibrary(tools);
  const libraryKey = trpc.library.get.queryKey();
  const removing = (folder: Folder) => ({
    ...optimistic<Library, { id: string }>(queryClient, libraryKey, (library, input) => withoutItem(library, folder, input.id)),
    ...refresh,
  });

  const saveLook = (name: string, animation: Animation, extra: { readonly id?: string; readonly notes?: string } = {}) =>
    run(trpc.library.saveLook.mutationOptions(refresh), { name, animation, ...extra });

  return {
    /** Keeps an animation as a look in Mine. With an id it takes the place of that look. */
    saveLook,
    copyLook: (look: LookView) => void saveLook(`${look.name} copy`, look.animation),
    exportLook: (look: LookView) => void sendFile(`${look.name}.json`, JSON.stringify({ name: look.name, animation: look.animation }, null, 2)),
    deleteLook: (look: LookView) => void run(trpc.library.deleteLook.mutationOptions(removing('looks')), { id: look.id }),
    /** Adds a look from a file the person picks. */
    importLook: async () => {
      const file = await pickFile();
      if (!file) return;
      const look = await run(trpc.library.importLook.mutationOptions(refresh), { fileName: file.name, text: file.text });
      if (look) showNotice(`${look.name} is in Mine`);
    },
    fetchPublished: async () => {
      const added = await run(trpc.library.fetchPublished.mutationOptions(refresh), undefined);
      if (!added) return;
      showNotice(added.length === 0 ? 'No new published looks' : `${added.length} new in Mine`);
    },
    keepPalette: (name: string, colours: readonly string[]) =>
      void run(trpc.library.savePalette.mutationOptions(refresh), { name, colours: [...colours] }),
    deletePalette: (id: string) => void run(trpc.library.deletePalette.mutationOptions(removing('palettes')), { id }),
    /** Keeps what the lights of a target show now as a scene. */
    saveScene: (name: string, target: Target) => {
      const current = view();
      if (!current) return;
      const lights = lightsOfTarget(current, target).flatMap(({ light }) =>
        light.animation
          ? [{ id: light.id, name: light.name, room: light.roomId, is_on: light.isOn, brightness: light.brightness, animation: light.animation }]
          : [],
      );
      if (lights.length > 0) void run(trpc.library.saveScene.mutationOptions(refresh), { name, roomId: target.roomId, lights });
    },
    renameScene: (scene: SceneView, name: string) => {
      if (name.trim() !== '') void run(trpc.library.saveScene.mutationOptions(refresh), { ...scene.scene, name: name.trim() });
    },
    /** Sets a scene to what its lights show now. */
    updateScene: (scene: SceneView) => {
      const live = new Map((view()?.lights ?? []).map(({ light }) => [light.id, light]));
      const lights = scene.scene.lights.map((kept) => {
        const light = live.get(kept.id);
        return light?.animation ? { ...kept, is_on: light.isOn, brightness: light.brightness, animation: light.animation } : kept;
      });
      void run(trpc.library.saveScene.mutationOptions(refresh), { ...scene.scene, lights });
    },
    deleteScene: (scene: SceneView) => void run(trpc.library.deleteScene.mutationOptions(removing('scenes')), { id: scene.id }),
    savePreset: (look: LookView, name: string, values: Readonly<Record<string, unknown>>) =>
      void run(trpc.library.savePreset.mutationOptions(refresh), { name, lookName: look.name, values: { ...values } }),
    deletePreset: (preset: PresetView) => void run(trpc.library.deletePreset.mutationOptions(removing('presets')), { id: preset.id }),
    saveFragment: (document: FragmentDocument) => void run(trpc.library.saveFragment.mutationOptions(refresh), { document }),
    deleteFragment: (id: string) => void run(trpc.library.deleteFragment.mutationOptions(removing('fragments')), { id }),
  };
}
