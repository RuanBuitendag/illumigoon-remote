/*
 * Reads data that came from outside the app, such as a file or an answer of a server, without a cast.
 */

export function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isList(value: unknown): value is readonly unknown[] {
  return Array.isArray(value);
}

/** One field of an object. Undefined when the value is no object. */
export const fieldOf = (value: unknown, key: string): unknown => (isRecord(value) ? value[key] : undefined);

/** The value as a list. Empty when the value is no list. */
export const listOf = (value: unknown): readonly unknown[] => (isList(value) ? value : []);
