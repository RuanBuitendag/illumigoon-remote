import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import type { PatchEdit } from '../../../domain';
import { Setting } from './setting';
import { edited } from './story-support';

const SPEED = { label: 'Speed', min: 0, max: 4 };

function SpeedSetting({ editor, target }: { readonly editor: PatchEdit; readonly target: string | null }) {
  const [value, setValue] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  return <Setting editor={editor} target={target} parameter={SPEED} value={value} onChange={setValue} open={open} onOpen={setOpen} />;
}

const Movable = edited(({ editor }) => <SpeedSetting editor={editor} target="L0.emitter.speed" />);
const Fixed = edited(({ editor }) => <SpeedSetting editor={editor} target={null} />);

/** One number of the look. A mover can move it, and Tune can get a control for it. */
const meta = {
  title: 'Pages/Home/Setting',
  component: Movable,
} satisfies Meta<typeof Movable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const CanMove: Story = {};

/** A number that nothing can move is a plain slider. */
export const CannotMove: Story = { render: () => <Fixed /> };
