import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { LooksPanel } from './looks-panel';
import { Housed } from './story-support';

/** What plays: the look keys of the target, its scenes, and every look when the person asks for them. */
const meta = {
  title: 'Pages/Home/Looks panel',
  component: Housed,
  args: { part: LooksPanel },
} satisfies Meta<typeof Housed>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Room: Story = { args: { start: { target: 'Lounge' } } };

export const House: Story = {};

/** Every look, in its groups, with the search field. */
export const AllLooks: Story = { args: { start: { target: 'Lounge', library: true } } };

/** A tap on a key plays the look in the room. The key shows that it plays. */
export const TapPlays: Story = {
  args: { start: { target: 'Lounge' } },
  play: async ({ canvas, userEvent }) => {
    const keys = await canvas.findAllByRole('button', { name: /Tap to play in Lounge/ });
    const other = keys.find((key) => key.getAttribute('aria-pressed') === 'false');
    if (!other) throw new Error('The story needs a look that does not play');
    await userEvent.click(other);
    await waitFor(() => expect(other).toHaveAttribute('aria-pressed', 'true'));
  },
};
