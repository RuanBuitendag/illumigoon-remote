import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { LineSlider } from './line-slider';

const meta = {
  title: 'Design system/LineSlider',
  component: LineSlider,
  args: { label: 'Level', value: 70, unit: '%', onChange: fn() },
} satisfies Meta<typeof LineSlider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
