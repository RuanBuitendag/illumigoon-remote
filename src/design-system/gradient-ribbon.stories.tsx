import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { expect, fn } from 'storybook/test';
import { GradientRibbon } from './gradient-ribbon';

const meta = {
  title: 'Design system/Gradient ribbon',
  component: GradientRibbon,
  args: { label: 'Dusk colours', colours: ['#ff2a6d', '#7b2cff', '#05d9e8'], selected: null, onSelect: fn() },
  render: function Render(args) {
    const [, update] = useArgs<typeof args>();
    return (
      <GradientRibbon
        {...args}
        onSelect={(index) => {
          update({ selected: index });
          args.onSelect(index);
        }}
      />
    );
  },
} satisfies Meta<typeof GradientRibbon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ThreeColours: Story = {};

export const SixColours: Story = {
  args: { colours: ['#00f5d4', '#00bbf9', '#9b5de5', '#f15bb5', '#ff006e', '#3a86ff'] },
};

export const StopSelected: Story = { args: { selected: 1 } };

/** A tap on a stop selects it. */
export const TapSelectsStop: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Colour 3 of 3' }));
    await expect(args.onSelect).toHaveBeenCalledWith(2);
  },
};
