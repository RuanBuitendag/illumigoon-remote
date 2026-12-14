import { describe, expect, it } from 'vitest';
import { channelsOf, hexOf, hexToHsv, hsvToHex } from './colour';

describe('colours', () => {
  it.each(['#ff0000', '#00ff00', '#0000ff', '#ff2d95', '#ffffff'])('keeps %s through hue and vividness and back', (hex) => {
    expect(hsvToHex(hexToHsv(hex))).toBe(hex);
  });

  it('reads white as no vividness, and a pure colour as full vividness', () => {
    expect(hexToHsv('#ffffff').vivid).toBe(0);
    expect(hexToHsv('#0000ff')).toEqual({ hue: 240, vivid: 100 });
  });

  it('reads the colour a light sends, and a hex string with or without the hash', () => {
    expect(hexOf({ r: 255, g: 45, b: 149 })).toBe('#ff2d95');
    expect(hexOf('FF2D95')).toBe('#ff2d95');
    expect(hexOf('#ff2d95')).toBe('#ff2d95');
  });

  it('gives null for what is not a colour', () => {
    expect(hexOf('red')).toBeNull();
    expect(hexOf({ r: 255, g: 45 })).toBeNull();
    expect(hexOf(null)).toBeNull();
  });

  it('gives a light the three channels of a hex colour', () => {
    expect(channelsOf('#ff2d95')).toEqual({ r: 255, g: 45, b: 149 });
  });
});
