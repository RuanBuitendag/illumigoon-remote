import type { Meta, StoryObj } from '@storybook/react-vite';
import { SizeMeter } from './size-meter';

const meta = {
  title: 'Composites/Size meter',
  component: SizeMeter,
  args: { label: 'How much of the memory of a light the look uses', share: 0.4 },
  decorators: [(Story) => <div style={{ width: 350 }}>{Story()}</div>],
} satisfies Meta<typeof SizeMeter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Fits: Story = {};

export const Over: Story = { args: { share: 1.3 } };
