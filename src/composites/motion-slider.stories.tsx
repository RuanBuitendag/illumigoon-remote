import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Text } from '../design-system';
import { MotionSlider } from './motion-slider';

const meta = {
  title: 'Composites/Motion slider',
  component: MotionSlider,
  args: { label: 'Scale', value: 2, min: 0, max: 8, step: 0.1, unit: 'cyc', onChange: fn() },
  decorators: [(Story) => <div style={{ width: 350 }}>{Story()}</div>],
} satisfies Meta<typeof MotionSlider>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Nothing moves the number. The dot opens what can. */
export const Still: Story = { args: { onToggle: fn() } };

/** A mover carries the number. The key shows the motion live, the line shows how far. */
export const Moving: Story = { args: { onToggle: fn(), motion: { depth: 0.5, wave: (seconds) => Math.sin(seconds * 3) } } };

export const Open: Story = { args: { onToggle: fn(), open: true, children: <Text tone="muted">The motion of the number</Text> } };

/** A number that nothing can move has no key. */
export const Fixed: Story = {};
