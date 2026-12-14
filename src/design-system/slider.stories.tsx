import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { expect, fireEvent, fn } from 'storybook/test';
import { Slider } from './slider';

const meta = {
  title: 'Design system/Slider',
  component: Slider,
  args: { label: 'Speed', value: 50, min: 0, max: 100, onChange: fn() },
  argTypes: {
    value: { control: { type: 'range', min: 0, max: 100 } },
    mode: { control: 'inline-radio', options: ['fill', 'pick'] },
  },
  render: function Render(args) {
    const [, update] = useArgs<typeof args>();
    return (
      <Slider
        {...args}
        onChange={(value) => {
          update({ value });
          args.onChange(value);
        }}
      />
    );
  },
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

/** White fill, for a plain amount. */
export const Plain: Story = {};

/** The fill takes the room's palette. */
export const InPaletteColours: Story = {
  args: { label: 'Size', value: 62, colours: ['#ff2a6d', '#7b2cff', '#05d9e8'] },
};

export const WithUnit: Story = {
  args: { label: 'Tempo', value: 124, min: 60, max: 180, unit: 'bpm', colours: ['#ff006e', '#8338ec', '#3a86ff'] },
};

/** Picks a point on a scale, here a hue. */
export const Pick: Story = {
  args: {
    label: 'Colour',
    mode: 'pick',
    hideValue: true,
    min: 0,
    max: 359,
    value: 200,
    colours: ['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ff0000'],
  },
};

export const Disabled: Story = { args: { disabled: true } };

/** A drag reports the new value. */
export const DragReportsValue: Story = {
  play: async ({ args, canvas }) => {
    await fireEvent.change(canvas.getByRole('slider', { name: /Speed/ }), { target: { value: '80' } });
    await expect(args.onChange).toHaveBeenCalledWith(80);
  },
};
