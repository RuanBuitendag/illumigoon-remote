import type { Meta, StoryObj } from '@storybook/react-vite';
import { TunePanel } from './tune-panel';
import { Housed } from './story-support';

/** How the look plays: its controls and its colours. */
const meta = {
  title: 'Pages/Home/Tune panel',
  component: Housed,
  args: { part: TunePanel },
} satisfies Meta<typeof Housed>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Room: Story = { args: { start: { target: 'Lounge', panel: 'tune' } } };

/** A look that the lights have built in gives the controls that it has. */
export const BuiltInLook: Story = { args: { start: { target: 'Kitchen', panel: 'tune' } } };

export const Palettes: Story = { args: { start: { target: 'Lounge', panel: 'tune', colours: 'palettes' } } };

export const SingleColours: Story = { args: { start: { target: 'Lounge', panel: 'tune', colours: 'single' } } };
