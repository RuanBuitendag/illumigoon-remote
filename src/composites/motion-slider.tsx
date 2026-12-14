import type { ReactNode } from 'react';
import { Scope, Slider, type Wave } from '../design-system';
import styles from './motion-slider.module.css';

type MotionSliderProps = {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  readonly unit?: string;
  /** What moves this number now, and how far. The key beside the slider then shows the motion live. */
  readonly motion?: { readonly depth: number; readonly wave: Wave };
  /** Opens and closes the motion of this number. Left out for a number nothing can move. */
  readonly onToggle?: () => void;
  readonly open?: boolean;
  readonly onChange: (value: number) => void;
  /** The motion of this number, shown under it while open. */
  readonly children?: ReactNode;
};

/** One number of a look. The key at its end shows whether the number moves by itself, and opens how. */
export function MotionSlider({ label, value, min, max, step = 1, unit, motion, onToggle, open = false, onChange, children }: MotionSliderProps) {
  return (
    <div className={styles.group}>
      <div className={styles.line}>
        <Slider label={label} value={value} min={min} max={max} step={step} {...(unit ? { unit } : {})} {...(motion ? { motion } : {})} onChange={onChange} />
        {onToggle ? (
          <button
            type="button"
            className={styles.key}
            aria-label={motion ? `${label} moves by itself. Change how` : `Make ${label} move by itself`}
            aria-expanded={open}
            onClick={onToggle}
          >
            {motion ? <Scope wave={motion.wave} /> : <span className={styles.dot} />}
          </button>
        ) : null}
      </div>
      {open && children ? <div className={styles.tray}>{children}</div> : null}
    </div>
  );
}
