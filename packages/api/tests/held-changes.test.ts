/* A change of the app wins over a late report of the light, until the light reports it or the hold ends. */
import type { Animation } from '@illumigoon/schemas';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { adopt, holdValues, newRecord, takeMissed } from '../src/light-record';

const look = (hue: number): Animation => ({
  type: 'patch',
  params: { name: 'Glow', surface: [{ key: 'hue', type: 'float', default: hue }, { key: 'speed', type: 'float', default: 0.5 }] },
});

function movedRecord() {
  const record = newRecord('10.0.0.1');
  adopt(record, 'light_state_res', { animation: look(0.1) });
  record.animation = look(0.6);
  holdValues(record, record.animation, ['hue']);
  return record;
}

describe('a colour the app moved', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('stays while the light still reports the old colour', () => {
    const record = movedRecord();
    adopt(record, 'light_state_res', { animation: look(0.1) });
    expect(record.animation).toEqual(look(0.6));
    expect(takeMissed(record)).toBe(false);
  });

  it('follows the light once it reports the new colour', () => {
    const record = movedRecord();
    adopt(record, 'light_state_res', { animation: look(0.6) });
    adopt(record, 'light_state_res', { animation: look(0.3) });
    expect(record.animation).toEqual(look(0.3));
  });

  it('goes back to what the light reports, and says so, when the hold ends', () => {
    vi.useFakeTimers();
    const record = movedRecord();
    vi.advanceTimersByTime(6000);
    adopt(record, 'light_state_res', { animation: look(0.1) });
    expect(record.animation).toEqual(look(0.1));
    expect(takeMissed(record)).toBe(true);
  });
});
