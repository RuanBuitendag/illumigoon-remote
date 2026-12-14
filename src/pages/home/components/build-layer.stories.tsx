import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect } from 'storybook/test';
import type { PatchEdit } from '../../../domain';
import { LayerPanel } from './build-layer';
import { STORY_PALETTES, edited } from './story-support';

const nothing = () => undefined;

function FirstLayer({ editor }: { readonly editor: PatchEdit }) {
  const [open, setOpen] = useState<string | null>(null);
  const [layer] = editor.patch.layers;
  if (!layer) return null;
  return (
    <LayerPanel editor={editor} palettes={STORY_PALETTES} layer={layer} index={0} open={open} onOpen={setOpen} onKeepPalette={nothing} onKeepPart={nothing} onSelect={nothing} />
  );
}

const Shown = edited(FirstLayer);

/** One layer as its chain: what it draws, each warp, how it mixes in, and its colour. */
const meta = {
  title: 'Pages/Home/Build layer',
  component: Shown,
} satisfies Meta<typeof Shown>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Source: Story = {};

/** A tap on a part of the chain opens that part. */
export const OpensThePartThatIsTapped: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('radio', { name: 'Blend' }));
    await expect(canvas.getByRole('radio', { name: 'Blend' })).toBeChecked();
    await expect(canvas.queryByRole('radiogroup', { name: 'What the layer draws' })).toBeNull();
  },
};
