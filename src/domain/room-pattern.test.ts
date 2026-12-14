import { describe, expect, it } from 'vitest';
import { patternOfPlaces, placesOf } from './room-pattern';

describe('room patterns', () => {
  it('puts every light on slot 0 when they run together', () => {
    expect(placesOf({ kind: 'together', spread: 1 }, 3)).toEqual([
      { slot: 0, count: 1 },
      { slot: 0, count: 1 },
      { slot: 0, count: 1 },
    ]);
  });

  it('deals a chase in the order of the lights, closer with a larger spread', () => {
    expect(placesOf({ kind: 'chase', spread: 1 }, 4).map(({ slot }) => slot)).toEqual([0, 1, 2, 3]);
    expect(placesOf({ kind: 'chase', spread: 2 }, 4).map(({ count }) => count)).toEqual([8, 8, 8, 8]);
    expect(placesOf({ kind: 'reverse', spread: 1 }, 4).map(({ slot }) => slot)).toEqual([3, 2, 1, 0]);
  });

  it('starts from the middle and skips every other light', () => {
    expect(placesOf({ kind: 'centre', spread: 1 }, 5)).toEqual([2, 1, 0, 1, 2].map((slot) => ({ slot, count: 3 })));
    expect(placesOf({ kind: 'centre', spread: 1 }, 4).map(({ slot }) => slot)).toEqual([1, 0, 0, 1]);
    expect(placesOf({ kind: 'alternate', spread: 1 }, 5).map(({ slot }) => slot)).toEqual([0, 3, 1, 4, 2]);
  });

  it('reads the pattern back from the places the lights report', () => {
    expect(patternOfPlaces([{ slot: 0, count: 1 }, { slot: 0, count: 1 }])).toEqual({ kind: 'together', spread: 1 });
    expect(patternOfPlaces([...placesOf({ kind: 'reverse', spread: 4 }, 4)])).toEqual({ kind: 'reverse', spread: 4 });
    expect(patternOfPlaces([{ slot: 0, count: 4 }, null, { slot: 2, count: 4 }, { slot: 3, count: 4 }])).toEqual({ kind: 'chase', spread: 1 });
    expect(patternOfPlaces([{ slot: 3, count: 7 }, { slot: 0, count: 4 }])).toBeNull();
  });

  it('reads a light on slot 0 with no count as in time with the room', () => {
    expect(patternOfPlaces([{ slot: 0, count: 1 }, { slot: 1, count: 2 }])).toEqual({ kind: 'chase', spread: 1 });
  });
});
