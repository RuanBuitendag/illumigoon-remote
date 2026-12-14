import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Pressable } from './pressable';
import { Text } from './text';

const meta = {
  title: 'Design system/Pressable',
  component: Pressable,
  args: {
    hint: 'Tap to play, hold to try',
    onPress: fn(),
    onHold: fn(),
    onHoldEnd: fn(),
    children: <Text kind="label">Tap me, or hold me</Text>,
  },
  argTypes: { children: { control: false } },
} satisfies Meta<typeof Pressable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Tap fires `onPress`. A 400 ms hold fires `onHold`, and the release fires `onHoldEnd`. */
export const TapAndHold: Story = {};

export const Selected: Story = { args: { selected: true } };

export const Disabled: Story = { args: { disabled: true } };
