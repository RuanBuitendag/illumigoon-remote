import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { EventRow } from './event-row';

const meta = {
  title: 'Composites/Event row',
  component: EventRow,
  args: {
    when: '18:00 to 23:30',
    what: 'Evening',
    detail: 'Every day',
    actions: [
      { name: 'Pause', onPress: fn() },
      { name: 'Remove', onPress: fn() },
    ],
  },
  decorators: [(Story) => <div style={{ width: 350 }}>{Story()}</div>],
} satisfies Meta<typeof EventRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};

export const Paused: Story = { args: { faded: true } };
