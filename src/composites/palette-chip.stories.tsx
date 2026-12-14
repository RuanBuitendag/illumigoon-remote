import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { PaletteChip } from './palette-chip';

const meta = {
  title: 'Composites/Palette chip',
  component: PaletteChip,
  args: { name: 'Neon', colours: ['#00f5d4', '#f15bb5', '#fee440'], selected: false, onPick: fn() },
} satisfies Meta<typeof PaletteChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};

export const Selected: Story = { args: { selected: true } };

export const TapPicks: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Neon/ }));
    await expect(args.onPick).toHaveBeenCalledOnce();
  },
};
