import type { Meta, StoryObj } from '@storybook/react-vite';
import { DayPanel } from './day-panel';
import { Housed } from './story-support';

/** When the look plays: the day of each room as a ribbon, and the times under it. */
const meta = {
  title: 'Pages/Home/Day panel',
  component: Housed,
  args: { part: DayPanel },
} satisfies Meta<typeof Housed>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Room: Story = { args: { start: { target: 'Kitchen', panel: 'day' } } };

export const House: Story = { args: { start: { panel: 'day' } } };

/** The form for a new time. */
export const AddATime: Story = { args: { start: { target: 'Kitchen', panel: 'day', composing: true } } };
