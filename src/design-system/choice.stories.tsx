import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Choice } from './choice';

const meta = {
  title: 'Design system/Choice',
  component: Choice,
  args: {
    label: 'Off timer',
    value: '30',
    onChange: fn(),
    options: [
      { value: 'off', name: 'Off' },
      { value: '15', name: '15 min' },
      { value: '30', name: '30 min' },
      { value: '60', name: '1 hour' },
      { value: '120', name: '2 hours' },
    ],
  },
} satisfies Meta<typeof Choice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Wrap: Story = {};

/** One line that scrolls sideways, for a long list such as the lights of a room. */
export const Row: Story = { args: { layout: 'row' } };

/** A list of values: each pill turns on and off by itself, as for the days of a schedule. */
export const Many: Story = { args: { label: 'Days', value: ['15', '60'] } };
