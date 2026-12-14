import type { Decorator } from '@storybook/react-vite';
import { useEffect, useState, type ReactNode } from 'react';
import { ApiProvider, blankPatch, useHouse, usePatchEdit, type Palette, type PatchEdit } from '../../../domain';
import { demoHouse, fakeBackend, type FakeWorldOptions } from '../../../domain/in-page';
import { START, type Props, type View } from './view';

/** A house of fake lights for one story. Each story gets its own, so a change in one does not show in the next. */
function FakeHouse({ options, children }: { readonly options: FakeWorldOptions; readonly children: ReactNode }) {
  const [backend] = useState(() => fakeBackend(options));
  useEffect(() => backend.stop, [backend]);
  return <ApiProvider client={backend.client}>{children}</ApiProvider>;
}

/** Runs the real API on fake lights: the demo house, or the house that the story names in `parameters.house`. */
export const withFakeHouse: Decorator = (Story, context) => {
  const make = (context.parameters['house'] ?? demoHouse) as () => FakeWorldOptions;
  return (
    <FakeHouse options={make()}>
      <Story />
    </FakeHouse>
  );
};

type Part = (props: Props) => ReactNode;
type HousedProps = { readonly part: Part; readonly start?: Partial<View>; readonly house?: () => FakeWorldOptions };

function Inside({ part: Shown, start }: { readonly part: Part; readonly start: Partial<View> }) {
  const { view: house, actions } = useHouse();
  const [view, setView] = useState<View>({ ...START, ...start });
  if (!house) return null;
  const go = (change: Partial<View>) => {
    setView((current) => ({ ...current, ...change }));
  };
  return <Shown house={house} actions={actions} view={view} go={go} />;
}

/** A part of the page on fake lights, with what the page gives it: the house, the actions and where the person is. */
export function Housed({ part, start = {}, house = demoHouse }: HousedProps) {
  return (
    <FakeHouse options={house()}>
      <Inside part={part} start={start} />
    </FakeHouse>
  );
}

export const STORY_COLOURS = ['#ff2d95', '#3b5bff', '#3bf0ff'];

export const STORY_PALETTES: readonly Palette[] = [
  { id: 'neon', name: 'Neon', group: 'Neon', colours: STORY_COLOURS },
  { id: 'reef', name: 'Reef', group: 'Ocean', colours: ['#00e5ff', '#00ff9d', '#1b3bff'] },
  { id: 'ember', name: 'Ember', group: 'Fire', colours: ['#ff1f3d', '#ff2d95', '#ffe23b'] },
];

/** A part of Build with an editor on a new look of one layer. */
export function edited(Part: (props: { readonly editor: PatchEdit }) => ReactNode) {
  return function Edited() {
    const editor = usePatchEdit(
      blankPatch('Story look', STORY_COLOURS),
      STORY_PALETTES.map((palette) => palette.colours),
    );
    return <Part editor={editor} />;
  };
}
