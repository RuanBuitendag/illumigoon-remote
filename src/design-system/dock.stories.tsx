import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Dock } from './dock';

const meta = {
  title: 'Design system/Dock',
  component: Dock,
  args: { label: 'Views', items: [{ value: 'looks', name: 'Looks' }, { value: 'tune', name: 'Tune' }, { value: 'day', name: 'Day' }], value: 'looks', onChange: fn() },
} satisfies Meta<typeof Dock>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
