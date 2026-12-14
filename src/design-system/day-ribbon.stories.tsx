import type { Meta, StoryObj } from '@storybook/react-vite';
import { DayRibbon } from './day-ribbon';

const meta = {
  title: 'Design system/DayRibbon',
  component: DayRibbon,
  args: {
    label: 'Today',
    now: 20.5,
    spans: [
      { id: 'evening', from: 18, to: 23.5, paint: 'linear-gradient(to right, #ff00aa, #6a00ff, #00e5ff)' },
      { id: 'lock', from: 22, to: 6, paint: '', kind: 'hold' },
    ],
  },
} satisfies Meta<typeof DayRibbon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
