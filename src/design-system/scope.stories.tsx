import type { Meta, StoryObj } from '@storybook/react-vite';
import { Scope } from './scope';

const meta = {
  title: 'Design system/Scope',
  component: Scope,
  args: { wave: (seconds: number) => Math.sin(seconds * 4) },
} satisfies Meta<typeof Scope>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sine: Story = {};

export const Pulse: Story = { args: { wave: (seconds: number) => Math.exp(-((seconds * 2) % 1) * 5) * 2 - 1 } };
