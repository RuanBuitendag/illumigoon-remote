import type { Meta, StoryObj } from '@storybook/react-vite';
import { Text } from './text';

const meta = {
  title: 'Design system/Text',
  component: Text,
  args: { kind: 'body', tone: 'normal', children: 'Fades out at 23:30' },
  argTypes: {
    kind: { control: 'select', options: ['display', 'title', 'body', 'label', 'caption'] },
    tone: { control: 'select', options: ['normal', 'muted', 'faint', 'good', 'bad', 'attention'] },
  },
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The room name. */
export const Display: Story = { args: { kind: 'display', children: 'Lounge' } };

/** The name of a palette or a look. */
export const Title: Story = { args: { kind: 'title', children: 'Ink Drop' } };

export const Body: Story = {};

export const Label: Story = { args: { kind: 'label', children: 'Brightness' } };

export const Caption: Story = { args: { kind: 'caption', tone: 'muted' } };

export const Bad: Story = { args: { kind: 'caption', tone: 'bad', children: 'Not answering' } };

export const Attention: Story = { args: { kind: 'caption', tone: 'attention', children: 'Update ready' } };
