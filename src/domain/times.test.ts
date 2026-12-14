import { describe, expect, it } from 'vitest';
import { daysOfMask, maskOfDays, minutesOf, nextMoment, timeOf } from './times';

describe('times of day', () => {
  it('turns a clock time into minutes and back', () => {
    expect(minutesOf('18:30')).toBe(1110);
    expect(timeOf(1110)).toBe('18:30');
    expect(timeOf(5)).toBe('00:05');
  });

  it('wraps a time past midnight and before it', () => {
    expect(timeOf(1440 + 15)).toBe('00:15');
    expect(timeOf(-30)).toBe('23:30');
  });

  it('keeps the days as one bit each, Sunday first', () => {
    expect(maskOfDays([1, 2, 3, 4, 5])).toBe(62);
    expect(daysOfMask(62)).toEqual([1, 2, 3, 4, 5]);
    expect(daysOfMask(127)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(daysOfMask(0)).toEqual([]);
  });

  it('finds the next moment of a time: today when it is still to come, else tomorrow', () => {
    const noon = new Date(2030, 0, 15, 12, 0).getTime();
    expect(new Date(nextMoment('18:30', noon))).toEqual(new Date(2030, 0, 15, 18, 30));
    expect(new Date(nextMoment('06:45', noon))).toEqual(new Date(2030, 0, 16, 6, 45));
  });
});
