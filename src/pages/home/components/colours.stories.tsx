import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fireEvent, fn } from 'storybook/test';
import { hexToHsv, hsvToHex } from '../../../domain';
import { Colours } from './colours';
import { STORY_COLOURS, STORY_PALETTES } from './story-support';

/** Steps two and three of colour: another palette, or the colours one by one. */
const meta = {
  title: 'Pages/Home/Colours',
  component: Colours,
  args: { colours: STORY_COLOURS, palettes: STORY_PALETTES, step: 'palettes', onStep: fn(), onChange: fn(), onKeep: fn() },
  render: function Render(args) {
    const [colours, setColours] = useState(args.colours);
    const change = (next: readonly string[]) => {
      setColours(next);
      args.onChange(next);
    };
    return <Colours {...args} colours={colours} onChange={change} />;
  },
} satisfies Meta<typeof Colours>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Palettes: Story = {};

export const Single: Story = { args: { step: 'single' } };

/** A control that holds one colour, not a palette. */
export const OneColour: Story = { args: { step: 'single', isSingle: true, colours: ['#ff2d95'] } };

/** Brightness 0 gives black, and the hue is still there when the brightness comes back. */
export const BrightnessMakesItDark: Story = {
  args: { step: 'single', isSingle: true, colours: ['#ff2d95'] },
  play: async ({ args, canvas }) => {
    const brightness = canvas.getByRole('slider', { name: 'Brightness' });
    await fireEvent.change(brightness, { target: { value: '0' } });
    await expect(args.onChange).toHaveBeenLastCalledWith(['#000000']);
    await fireEvent.change(brightness, { target: { value: '30' } });
    await expect(args.onChange).toHaveBeenLastCalledWith([hsvToHex({ ...hexToHsv('#ff2d95'), bright: 30 })]);
  },
};

/** A tap on a palette gives its colours. */
export const TapPicksAPalette: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Reef palette' }));
    await expect(args.onChange).toHaveBeenCalledWith(['#00e5ff', '#00ff9d', '#1b3bff']);
  },
};
