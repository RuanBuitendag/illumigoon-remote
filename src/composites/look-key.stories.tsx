import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { sampleDrift } from './sample-source';
import { LookKey } from './look-key';

const meta = {
  title: 'Composites/Look key',
  component: LookKey,
  args: { name: 'Ink Drop', source: sampleDrift, pressHint: 'Tap to play, hold to try', onPress: fn(), onHold: fn(), onHoldEnd: fn() },
  argTypes: { source: { control: false } },
  decorators: [(Story) => <div style={{ width: 170 }}>{Story()}</div>],
} satisfies Meta<typeof LookKey>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Tap plays the look. Hold tries it, and it goes back when you let go. */
export const Ready: Story = {};

export const Playing: Story = { args: { playing: true } };

export const WithNote: Story = { args: { note: 'Not on Back Left' } };
