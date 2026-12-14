import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './button';
import { Stack } from './stack';

const meta = {
  title: 'Design system/Stack',
  component: Stack,
  args: {
    direction: 'row',
    gap: 2,
    children: [<Button key="add" onPress={() => undefined}>Add a colour</Button>, <Button key="remove" onPress={() => undefined}>Remove this colour</Button>],
  },
  argTypes: {
    children: { control: false },
    direction: { control: 'inline-radio', options: ['row', 'column'] },
    gap: { control: 'select', options: [1, 2, 3, 4, 6, 8] },
  },
} satisfies Meta<typeof Stack>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Row: Story = {};

export const Column: Story = { args: { direction: 'column', align: 'start' } };
