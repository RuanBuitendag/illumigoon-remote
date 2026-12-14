import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Button } from './button';

const meta = {
  title: 'Design system/Button',
  component: Button,
  args: { children: 'Add a colour', kind: 'quiet', onPress: fn() },
  argTypes: { kind: { control: 'inline-radio', options: ['main', 'quiet'] } },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The one main action of a view. */
export const Main: Story = { args: { kind: 'main', children: 'Keep palette' } };

export const Quiet: Story = {};

export const Disabled: Story = { args: { disabled: true } };
