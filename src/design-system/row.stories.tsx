import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Row } from './row';

const meta = {
  title: 'Design system/Row',
  component: Row,
  args: { title: 'Off timer', value: 'Off', onPress: fn() },
} satisfies Meta<typeof Row>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithValue: Story = {};

export const WithDetail: Story = { args: { title: 'Back Left', detail: '1.2.448, can update', value: '' } };

export const Selected: Story = { args: { title: 'Front Left', selected: true } };
