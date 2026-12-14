import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { expect, fn } from 'storybook/test';
import { Button } from './button';
import { Sheet } from './sheet';
import { Text } from './text';

const meta = {
  title: 'Design system/Sheet',
  component: Sheet,
  args: { label: 'Front Left', open: true, onClose: fn(), children: null },
  argTypes: { children: { control: false } },
  render: function Render(args) {
    const [, update] = useArgs<typeof args>();
    return (
      <>
        <div style={{ padding: 20 }}>
          <Button onPress={() => update({ open: true })}>Open the sheet</Button>
        </div>
        <Sheet
          {...args}
          onClose={() => {
            update({ open: false });
            args.onClose();
          }}
        >
          <Text kind="title">Front Left</Text>
          <Text kind="body" tone="muted">
            A sheet holds the things you do rarely.
          </Text>
        </Sheet>
      </>
    );
  },
} satisfies Meta<typeof Sheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {};

export const Closed: Story = { args: { open: false } };

/** Escape closes the sheet. */
export const EscapeCloses: Story = {
  play: async ({ args, userEvent }) => {
    await userEvent.keyboard('{Escape}');
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};
