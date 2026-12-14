/* Times of day and days of the week, between what a person reads and what a light keeps. */

/** "18:30" as minutes after midnight. */
export function minutesOf(time: string): number {
  const [hour = '0', minute = '0'] = time.split(':');
  return Number(hour) * 60 + Number(minute);
}

/** Minutes after midnight as "18:30". */
export function timeOf(minutes: number): string {
  const whole = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
}

/** The time of day of a moment, as "18:30". */
export function timeOfMoment(moment: number): string {
  const date = new Date(moment);
  return timeOf(date.getHours() * 60 + date.getMinutes());
}

/** The next moment the clock shows this time: today, or tomorrow when it is past. */
export function nextMoment(time: string, now = Date.now()): number {
  const date = new Date(now);
  date.setHours(0, minutesOf(time), 0, 0);
  return date.getTime() > now ? date.getTime() : date.getTime() + 24 * 60 * 60 * 1000;
}

/** A light keeps the days as one bit each, Sunday first. */
export function daysOfMask(mask: number): readonly number[] {
  return [0, 1, 2, 3, 4, 5, 6].filter((day) => (mask & (1 << day)) !== 0);
}

export function maskOfDays(days: readonly number[]): number {
  return days.reduce((mask, day) => mask | (1 << day), 0);
}
