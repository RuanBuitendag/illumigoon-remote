import { describe, expect, it } from 'vitest';
import { channelsOf, hexOf, hexToHsv, hsvToHex, shownColour } from './colour';

describe('colours', () => {
  it.each(['#ff0000', '#00ff00', '#0000ff', '#ff2d95', '#ffffff', '#000000', '#300804', '#0a1030', '#404040'])('keeps %s through hue, vividness and brightness and back', (hex) => {
    expect(hsvToHex(hexToHsv(hex))).toBe(hex);
  });

  it('reads white as no vividness, and a pure colour as full vividness', () => {
    expect(hexToHsv('#ffffff').vivid).toBe(0);
    expect(hexToHsv('#0000ff')).toEqual({ hue: 240, vivid: 100, bright: 100 });
  });

  it('makes black at brightness 0 and a dark colour at a low brightness', () => {
    expect(hsvToHex({ hue: 330, vivid: 100, bright: 0 })).toBe('#000000');
    expect(hsvToHex({ hue: 0, vivid: 100, bright: 20 })).toBe('#330000');
    expect(hexToHsv('#330000').bright).toBe(20);
  });

  it('bakes in the palette multipliers the light applies, and changes nothing at 1', () => {
    expect(shownColour('#300804', 1, 1)).toBe('#300804');
    expect(shownColour('#400000', 1, 2)).toBe('#800000');
    expect(shownColour('#ff7f7f', 2, 1)).toBe('#ff0000');
    expect(shownColour('#000000', 2, 2)).toBe('#000000');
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
