import type { Meta, StoryObj } from '@storybook/react-vite';
import { LedStrip, type PixelSource } from './led-strip';

/** A sample source that knows nothing about Illumigoon looks. */
const rainbow: PixelSource = (seconds, index, count) => {
  const hue = (index / count + seconds * 0.1) % 1;
  const channel = (offset: number) => 255 * Math.max(0, Math.cos((hue - offset) * Math.PI * 2));
  return [channel(0), channel(1 / 3), channel(2 / 3)];
};

const meta = {
  title: 'Design system/LED strip',
  component: LedStrip,
  args: { source: rainbow, label: 'Strip', pixels: 60, level: 1, size: 'lane' },
  argTypes: {
    source: { control: false },
    level: { control: { type: 'range', min: 0, max: 1, step: 0.05 } },
    size: { control: 'inline-radio', options: ['lane', 'mini'] },
  },
  decorators: [(Story) => <div style={{ padding: '24px 0' }}>{Story()}</div>],
} satisfies Meta<typeof LedStrip>;

export default meta;
type Story = StoryObj<typeof LedStrip>;

/** A real light, with its glow on the wall. */
export const Playing: Story = {};

export const HalfBrightness: Story = { args: { level: 0.5 } };

export const Off: Story = { args: { source: null } };

/** A small preview, as in the look library. */
export const Mini: Story = { args: { size: 'mini', pixels: 40 } };
