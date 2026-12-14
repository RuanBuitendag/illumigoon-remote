import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { NameField } from './name-field';

/** A name that a light or the library keeps. */
const meta = {
  title: 'Pages/Home/Name field',
  component: NameField,
  args: { label: 'Name of the light', value: 'Shelf', onCommit: fn() },
} satisfies Meta<typeof NameField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Named: Story = {};

/** The new name goes out one time, when the person leaves the field. */
export const CommitsOnLeave: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const field = canvas.getByRole('textbox', { name: 'Name of the light' });
    await userEvent.clear(field);
    await userEvent.type(field, 'Window');
    await expect(args.onCommit).not.toHaveBeenCalled();
    await userEvent.tab();
    await expect(args.onCommit).toHaveBeenCalledOnce();
    await expect(args.onCommit).toHaveBeenCalledWith('Window');
  },
};

/** An empty name or the same name does not go out. */
export const KeepsTheNameWhenEmpty: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.clear(canvas.getByRole('textbox', { name: 'Name of the light' }));
    await userEvent.tab();
    await expect(args.onCommit).not.toHaveBeenCalled();
  },
};
