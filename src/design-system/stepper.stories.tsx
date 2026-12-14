import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Stepper } from './stepper';

const meta = {
  title: 'Design system/Stepper',
  component: Stepper,
  args: { label: 'Blobs', value: 3, min: 1, max: 5, onChange: fn() },
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Middle: Story = {};

export const AtTheTop: Story = { args: { value: 5 } };
