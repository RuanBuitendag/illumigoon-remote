import type { Meta, StoryObj } from '@storybook/react-vite';
import { Build } from './build';
import { Housed } from './story-support';

/** The look of the target, taken apart into one strip for each layer. */
const meta = {
  title: 'Pages/Home/Build',
  component: Housed,
  args: { part: Build },
} satisfies Meta<typeof Housed>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Layers: Story = { args: { start: { target: 'Lounge', building: true } } };

export const Roll: Story = { args: { start: { target: 'Lounge', building: true, sheet: 'roll' } } };

export const SaveTheLook: Story = { args: { start: { target: 'Lounge', building: true, sheet: 'save-patch' } } };

/** The Kitchen plays a look that its lights have built in, so there are no layers. */
export const NoLayers: Story = { args: { start: { target: 'Kitchen', building: true } } };
