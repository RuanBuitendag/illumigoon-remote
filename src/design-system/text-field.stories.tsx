import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { TextField } from './text-field';

const meta = {
  title: 'Design system/Text field',
  component: TextField,
  args: { label: 'Name', value: '', onChange: fn() },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Filled: Story = { args: { value: 'Sunday morning' } };

export const Notes: Story = { args: { label: 'Notes', multiline: true } };

/** A secret, such as the key of the home network. The field hides what the person types. */
export const Password: Story = { args: { label: 'Network key', type: 'password', value: 'made-up-key' } };

export const Time: Story = { args: { label: 'At', type: 'time', value: '18:30' } };

/** The field says that the person is done when they press Enter. */
export const EnterCommits: Story = {
  args: { value: 'Shelf', onCommit: fn() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Name' }), '{Enter}');
    await expect(args.onCommit).toHaveBeenCalledOnce();
  },
};
