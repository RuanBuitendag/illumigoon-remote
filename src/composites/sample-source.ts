import type { PixelSource } from '../design-system';

/** A sample source for the stories. A composite does not know the Illumigoon looks. */
export const sampleDrift: PixelSource = (seconds, index, count) => {
  const wave = 0.5 + 0.5 * Math.sin((index / count) * 6 + seconds * 2);
  return [255 * wave, 40, 255 * (1 - wave)];
};
