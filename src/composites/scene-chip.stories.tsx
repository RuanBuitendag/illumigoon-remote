import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { SceneChip } from './scene-chip';

const meta = {
  title: 'Composites/Scene chip',
  component: SceneChip,
  args: { name: 'Evening', colours: ['#ff2d95', '#3b5bff'], pressHint: 'Tap to play, hold to try', onPress: fn(), onHold: fn(), onHoldEnd: fn() },
} satisfies Meta<typeof SceneChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};

export const Playing: Story = { args: { playing: true } };

/** A key in the same row that is not a scene, such as the way to the list of scenes. */
export const Plain: Story = { args: { name: 'Scenes', colours: [] } };
