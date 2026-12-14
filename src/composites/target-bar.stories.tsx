import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { TargetBar } from './target-bar';

const meta = {
  title: 'Composites/Target bar',
  component: TargetBar,
  args: {
    label: 'What the controls change',
    items: [
      { value: 'house', name: 'House' },
      { value: 'lounge', name: 'Lounge' },
      { value: 'bedroom', name: 'Bedroom' },
    ],
    value: 'house',
    onChange: fn(),
    moreLabel: 'Setup',
    onMore: fn(),
  },
  decorators: [(Story) => <div style={{ width: 350 }}>{Story()}</div>],
} satisfies Meta<typeof TargetBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};

/** The dot says that something behind the key needs a look. */
export const Marked: Story = { args: { moreMarked: true } };
