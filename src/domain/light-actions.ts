/* The changes a person makes to what lights show: power, level, look, values, colours, scenes. */
import type { House, LightChange, LightChangeInput, Settings } from '@illumigoon/schemas';
import { lightsThatCannot, playsSame, type LightView, type SceneView } from './house-view';
import { colourValue, controlValue, type ColourControl, type Control, type LookView, type PresetView } from './look-view';
import { showNotice } from './notice';
import { optimistic, withChanges, withSettings, withValues } from './optimistic';
import { changesBack, idsOf, nameOfTarget, reachable, WHOLE_HOUSE, type Target } from './target';
import type { Tools } from './tools';

/** A room keeps its last six looks. */
const RECENT = 6;

const names = (lights: readonly LightView[]) => lights.map((light) => light.name).join(', ');

export function lightActions(tools: Tools) {
  const { trpc, queryClient, run, view } = tools;
  const houseKey = trpc.house.get.queryKey();
  let tried: readonly LightChange[] | null = null;

  const change = (changes: readonly LightChange[]) => {
    if (changes.length === 0) return;
    const options = trpc.lights.change.mutationOptions(
      optimistic<House, { changes: LightChangeInput[] }>(queryClient, houseKey, (house, input) => withChanges(house, input.changes)),
    );
    void run(options, { changes: [...changes] });
  };

  const setValues = (lights: readonly LightView[], values: Readonly<Record<string, unknown>>) => {
    if (lights.length === 0) return;
    type Input = { ids: string[]; values: Record<string, unknown> };
    const options = trpc.lights.setValues.mutationOptions(
      optimistic<House, Input>(queryClient, houseKey, (house, input) => withValues(house, input.ids, input.values)),
    );
    void run(options, { ids: idsOf(lights), values: { ...values } });
  };

  const remember = (lights: readonly LightView[], look: LookView) => {
    const settings = queryClient.getQueryData<Settings>(trpc.settings.get.queryKey());
    if (!settings) return;
    const recentLooks = { ...settings.recentLooks };
    for (const roomId of new Set(lights.map((light) => light.roomId))) {
      recentLooks[roomId] = [look.id, ...(recentLooks[roomId] ?? []).filter((id) => id !== look.id)].slice(0, RECENT);
    }
    const settingsKey = trpc.settings.get.queryKey();
    const options = trpc.settings.update.mutationOptions(
      optimistic<Settings, { recentLooks?: Record<string, string[]> | undefined }>(queryClient, settingsKey, withSettings),
    );
    void run(options, { recentLooks });
  };

  /** The lights of a target that play the look the target plays, so a value goes only to them. */
  const players = (target: Target, look: LookView) => {
    const current = view();
    return current ? reachable(current, target).filter((light) => playsSame(light.light, look)) : [];
  };

  const withTarget = <Result,>(target: Target, act: (lights: readonly LightView[], name: string) => Result) => {
    const current = view();
    return current ? act(reachable(current, target), nameOfTarget(current, target)) : undefined;
  };

  return {
    setPower: (target: Target, isOn: boolean) =>
      withTarget(target, (lights) => {
        change(lights.map((light) => ({ id: light.id, state: { is_on: isOn } })));
      }),
    /** 0 to 100. */
    setLevel: (target: Target, level: number) =>
      withTarget(target, (lights) => {
        change(lights.map((light) => ({ id: light.id, state: { brightness: level / 100 } })));
      }),
    find: (lightId: string, isOn: boolean) => void run(trpc.lights.find.mutationOptions(), { ids: [lightId], isOn }),
    playLook: (target: Target, look: LookView) =>
      withTarget(target, (lights, name) => {
        const cannot = lightsThatCannot(look, lights);
        const able = lights.filter((light) => !cannot.includes(light));
        if (able.length === 0) return;
        const back = changesBack(able);
        change(able.map((light) => ({ id: light.id, state: { is_on: true, animation: look.animation } })));
        remember(able, look);
        const note = cannot.length > 0 ? `. Not on ${names(cannot)}` : '';
        showNotice(`${look.name} plays in ${name}${note}`, () => {
          change(back);
        });
      }),
    /** Hold to try: the lights show the changes until `stopTrying`. */
    tryLook: (target: Target, look: LookView) =>
      withTarget(target, (lights) => {
        const able = lights.filter((light) => !lightsThatCannot(look, lights).includes(light));
        tried ??= changesBack(able);
        change(able.map((light) => ({ id: light.id, state: { is_on: true, animation: look.animation } })));
      }),
    tryScene: (scene: SceneView) =>
      withTarget(WHOLE_HOUSE, (lights) => {
        const inScene = lights.filter((light) => scene.scene.lights.some((kept) => kept.id === light.id));
        tried ??= changesBack(inScene);
        change(sceneChanges(scene, inScene));
      }),
    stopTrying: () => {
      if (tried) change(tried);
      tried = null;
    },
    applyScene: (scene: SceneView) =>
      withTarget(WHOLE_HOUSE, (lights) => {
        const inScene = lights.filter((light) => scene.scene.lights.some((kept) => kept.id === light.id));
        const back = changesBack(inScene);
        change(sceneChanges(scene, inScene));
        showNotice(`${scene.name} is on`, () => {
          change(back);
        });
      }),
    setValue: (target: Target, look: LookView, control: Control, value: number) => {
      setValues(players(target, look), { [control.id]: controlValue(control, value) });
    },
    setColours: (target: Target, look: LookView, control: ColourControl, colours: readonly string[]) => {
      setValues(players(target, look), { [control.id]: colourValue(control, colours) });
    },
    applyPreset: (target: Target, look: LookView, preset: PresetView) => {
      setValues(players(target, look), preset.values);
    },
    /** Sends a look while a person builds it. `inPlace` keeps the look in motion through the change. */
    sendAnimation: (target: Target, animation: LightChange['state']['animation'], inPlace: boolean) =>
      withTarget(target, (lights) => {
        const able = lights.filter((light) => light.playsPatches);
        change(able.map((light) => ({ id: light.id, state: { is_on: true, ...(animation ? { animation } : {}) }, inPlace })));
      }),
    change,
  };
}

function sceneChanges(scene: SceneView, lights: readonly LightView[]): readonly LightChange[] {
  const reach = new Set(idsOf(lights));
  return scene.scene.lights
    .filter((kept) => reach.has(kept.id))
    .map((kept) => ({ id: kept.id, state: { is_on: kept.is_on, brightness: kept.brightness, animation: kept.animation } }));
}
