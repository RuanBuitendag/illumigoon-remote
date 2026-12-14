import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { sampleDrift } from './sample-source';
import { StripRow } from './strip-row';

const meta = {
  title: 'Composites/Strip row',
  component: StripRow,
  args: { name: 'Lounge', detail: 'Liquid Blobs', source: sampleDrift, pressHint: 'Open', onPress: fn() },
  argTypes: { source: { control: false } },
  decorators: [(Story) => <div style={{ width: 350 }}>{Story()}</div>],
} satisfies Meta<typeof StripRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};

/** A room: its lights by name, and its own power. */
export const WithPower: Story = {
  args: {
    parts: [
      { name: 'Front Left', on: true },
      { name: 'Back Left', on: false },
    ],
    power: { label: 'Lounge power', on: true, onToggle: fn() },
  },
};

/** One light or one layer: the name beside the strip. */
export const Inline: Story = { args: { name: 'Front Left', layout: 'inline' } };

export const Chosen: Story = { args: { name: 'Front Left', layout: 'inline', state: 'chosen' } };

export const Other: Story = { args: { name: 'Front Left', layout: 'inline', state: 'other' } };

export const NoAnswer: Story = { args: { name: 'Shelf', layout: 'inline', note: 'No answer' } };
