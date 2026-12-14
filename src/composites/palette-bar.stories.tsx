import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { PaletteBar } from './palette-bar';

const meta = {
  title: 'Composites/Palette bar',
  component: PaletteBar,
  args: { label: 'The colours. Change them', colours: ['#00f5d4', '#3b5bff', '#d23bff', '#ff2d95'], onPress: fn() },
  decorators: [(Story) => <div style={{ width: 350 }}>{Story()}</div>],
} satisfies Meta<typeof PaletteBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};
