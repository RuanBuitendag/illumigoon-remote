import { fieldOf } from '@illumigoon/schemas';

/** Hue and vividness for the palette editor. LEDs look best bright, so lightness stays fixed. */
export type Hsv = { readonly hue: number; readonly vivid: number };

function toHex(value: number): string {
  return Math.round(Math.max(0, Math.min(255, value))).toString(16).padStart(2, '0');
}

/** `hue` 0 to 360, `vivid` 0 (white) to 100 (full colour). */
export function hsvToHex({ hue, vivid }: Hsv): string {
  const saturation = vivid / 100;
  const channel = (offset: number) => {
    const k = (offset + hue / 60) % 6;
    return 255 * (1 - saturation * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return `#${toHex(channel(5))}${toHex(channel(3))}${toHex(channel(1))}`;
}

export function hexToHsv(hex: string): Hsv {
  const value = Number.parseInt(hex.slice(1), 16);
  const red = ((value >> 16) & 255) / 255;
  const green = ((value >> 8) & 255) / 255;
  const blue = (value & 255) / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  let hue = 0;
  if (delta > 0) {
    if (max === red) hue = ((green - blue) / delta) % 6;
    else if (max === green) hue = (blue - red) / delta + 2;
    else hue = (red - green) / delta + 4;
  }
  return { hue: (hue * 60 + 360) % 360, vivid: max === 0 ? 0 : (delta / max) * 100 };
}

type Channels = { readonly r: number; readonly g: number; readonly b: number };

function isChannels(value: unknown): value is Channels {
  return ['r', 'g', 'b'].every((key) => typeof fieldOf(value, key) === 'number');
}

/** `{r, g, b}` as a light sends it, or a hex string with or without `#`, as `#rrggbb`. Null for anything else. */
export function hexOf(value: unknown): string | null {
  if (isChannels(value)) return `#${toHex(value.r)}${toHex(value.g)}${toHex(value.b)}`;
  if (typeof value === 'string' && /^#?[0-9a-f]{6}$/i.test(value)) return `#${value.replace('#', '').toLowerCase()}`;
  return null;
}

/** `#rrggbb` as the `{r, g, b}` a light takes. */
export function channelsOf(hex: string): Channels {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}
