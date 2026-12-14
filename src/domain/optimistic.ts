/*
 * What the house will look like after a change, so the page shows the change at once. When the API
 * refuses the change, the page goes back to the house it had.
 */
import { animationWithValues } from '@illumigoon/api';
import type { House, Library, Light, LightChangeInput, Settings, SettingsChange } from '@illumigoon/schemas';
import type { QueryClient, QueryKey } from '@tanstack/react-query';

function changed(light: Light, { state }: LightChangeInput): Light {
  return {
    ...light,
    isOn: state.is_on ?? light.isOn,
    brightness: state.brightness ?? light.brightness,
    animation: state.animation ? { ...state.animation, params: state.animation.params ?? {} } : light.animation,
  };
}

const eachLight = (house: House, change: (light: Light) => Light): House => ({ ...house, lights: house.lights.map((light) => change(light)) });

export function withChanges(house: House, changes: readonly LightChangeInput[]): House {
  const byId = new Map(changes.map((change) => [change.id, change]));
  return eachLight(house, (light) => {
    const change = byId.get(light.id);
    return change ? changed(light, change) : light;
  });
}

export function withValues(house: House, ids: readonly string[], values: Readonly<Record<string, unknown>>): House {
  return eachLight(house, (light) =>
    ids.includes(light.id) && light.animation ? { ...light, animation: animationWithValues(light.animation, values) } : light,
  );
}

export function withLight(house: House, id: string, change: Partial<Light>): House {
  return eachLight(house, (light) => (light.id === id ? { ...light, ...change } : light));
}

export function withSettings(settings: Settings, change: SettingsChange): Settings {
  const kept = Object.fromEntries(Object.entries(change).filter(([, value]) => value !== undefined));
  return { ...settings, ...kept };
}

type Folder = 'looks' | 'palettes' | 'scenes' | 'presets' | 'fragments';

export function withoutItem(library: Library, folder: Folder, id: string): Library {
  return { ...library, [folder]: library[folder].filter((item) => item.id !== id) };
}

type Before<Data> = { readonly before: Data | undefined };

/** The two parts of a mutation that show a change at once and take it back when it fails. */
export function optimistic<Data, Variables>(queryClient: QueryClient, queryKey: QueryKey, update: (data: Data, variables: Variables) => Data) {
  return {
    onMutate: async (variables: Variables): Promise<Before<Data>> => {
      await queryClient.cancelQueries({ queryKey });
      const before = queryClient.getQueryData<Data>(queryKey);
      if (before !== undefined) queryClient.setQueryData<Data>(queryKey, update(before, variables));
      return { before };
    },
    onError: (_error: unknown, _variables: Variables, context: Before<Data> | undefined) => {
      if (context?.before !== undefined) queryClient.setQueryData<Data>(queryKey, context.before);
    },
  };
}
