import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, waitFor } from 'storybook/test';
import { PowerButton } from './power-button';

const meta = {
  title: 'Design system/Power button',
  component: PowerButton,
  args: { label: 'Lounge power', on: true, onToggle: fn() },
  render: function Render(args) {
    const [on, setOn] = useState(args.on);
    return (
      <PowerButton
        {...args}
        on={on}
        onToggle={() => {
          setOn(!on);
          args.onToggle();
        }}
      />
    );
  },
} satisfies Meta<typeof PowerButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const On: Story = {};

export const Off: Story = { args: { on: false } };

export const Disabled: Story = { args: { disabled: true } };

export const TapTurnsOff: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const power = canvas.getByRole('button', { name: 'Lounge power' });
    await userEvent.click(power);
    await expect(args.onToggle).toHaveBeenCalledOnce();
    await waitFor(() => expect(power).toHaveAttribute('aria-pressed', 'false'));
  },
};
