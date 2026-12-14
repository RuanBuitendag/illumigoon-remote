import type { CSSProperties } from 'react';
import { rangeProps } from './range';
import shared from './shared.module.css';
import styles from './line-slider.module.css';

type LineSliderProps = {
  readonly label: string;
  readonly value: number;
  readonly min?: number;
  readonly max?: number;
  readonly unit?: string;
  readonly disabled?: boolean;
  readonly onChange: (value: number) => void;
};

/** A slider drawn as one thin line, for a setting that must stay out of the way. */
export function LineSlider({ label, value, min = 0, max = 100, unit, disabled = false, onChange }: LineSliderProps) {
  const style: CSSProperties = { '--line-share': `${((value - min) / (max - min)) * 100}%` };
  const shown = `${Math.round(value)}${unit ?? ''}`;
  return (
    <label className={styles.slider} style={style} data-disabled={disabled}>
      <span className={styles.track} aria-hidden="true">
        <span className={styles.fill} />
        <span className={styles.thumb} />
      </span>
      <span className={styles.value} aria-hidden="true">
        {shown}
      </span>
      <input className={shared.rangeInput} {...rangeProps({ label, shown, onChange })} min={min} max={max} value={value} disabled={disabled} />
    </label>
  );
}
