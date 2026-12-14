import type { ChangeEvent, InputHTMLAttributes } from 'react';

type RangeOptions = {
  readonly label: string;
  /** The value as a person reads it, for a screen reader. */
  readonly shown: string;
  readonly onChange: (value: number) => void;
};

/** What every drawn slider gives its native range input: the name, the value in words and the change as a number. */
export function rangeProps({ label, shown, onChange }: RangeOptions): InputHTMLAttributes<HTMLInputElement> {
  return {
    type: 'range',
    'aria-label': label,
    'aria-valuetext': shown,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      onChange(Number(event.currentTarget.value));
    },
  };
}
