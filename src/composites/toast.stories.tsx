import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Toast } from './toast';

const meta = {
  title: 'Composites/Toast',
  component: Toast,
  args: { text: 'Evening is on' },
  decorators: [(Story) => <div style={{ position: 'relative', height: 200, contain: 'layout' }}>{Story()}</div>],
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithUndo: Story = { args: { action: { name: 'Undo', onPress: fn() } } };

export const Plain: Story = {};
