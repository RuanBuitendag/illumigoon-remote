import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { MoverChip } from './mover-chip';

const meta = {
  title: 'Composites/Mover chip',
  component: MoverChip,
  args: { name: 'Time', wave: (seconds: number) => Math.sin(seconds * 6), pressHint: 'Tap to move the setting with it', onPress: fn() },
} satisfies Meta<typeof MoverChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};

export const Selected: Story = { args: { selected: true } };
