import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { PatchEdit } from '../../../domain';
import { MixPanel } from './build-mix';
import { edited } from './story-support';

const reshuffle = fn();

const Shown = edited(({ editor }: { readonly editor: PatchEdit }) => <MixPanel editor={editor} onReshuffle={reshuffle} />);

/** What belongs to the whole look: its master, each mover, and the controls that it gives Tune. */
const meta = {
  title: 'Pages/Home/Build mix',
  component: Shown,
} satisfies Meta<typeof Shown>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Master: Story = {};
