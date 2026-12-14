import { useEffect, useRef, type CSSProperties } from 'react';
import type { Wave } from './scope';
import { rangeProps } from './range';
import shared from './shared.module.css';
import styles from './slider.module.css';

type SliderProps = {
  /** The name shown inside the track, and read by screen readers. */
  readonly label: string;
  readonly value: number;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  /** Shown after the value, for example "bpm" or "%". */
  readonly unit?: string;
  /** The colours of the fill, left to right. White when left out. */
  readonly colours?: readonly string[];
  /**
   * `fill` shows how much, from the left. `pick` shows the whole gradient with a ring at the value,
   * for choosing a point on a scale such as a hue.
   */
  readonly mode?: 'fill' | 'pick';
  /** Leaves out the number, for scales where it means nothing to the reader, such as a hue. */
  readonly hideValue?: boolean;
  readonly disabled?: boolean;
  /**
   * Something moves this value by itself. `depth` from -1 to 1 is how far, as a share of half the range.
   * The slider draws the reach as a band and a dot that follows `wave` live.
   */
  readonly motion?: { readonly depth: number; readonly wave: Wave };
  readonly onChange: (value: number) => void;
};

/** Moves the needle with the wave, outside React, so a moving slider costs no render. */
function useNeedle(motion: SliderProps['motion'], share: number) {
  const needleRef = useRef<HTMLSpanElement>(null);
  const live = useRef({ motion, share });
  useEffect(() => {
    live.current = { motion, share };
  });
  const moving = motion !== undefined;
  useEffect(() => {
    if (!moving) return undefined;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const { motion: current, share: at } = live.current;
      const offset = current ? current.wave((now - start) / 1000) * current.depth * 0.5 : 0;
      if (needleRef.current) needleRef.current.style.left = `${Math.min(1, Math.max(0, at + offset)) * 100}%`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [moving]);
  return needleRef;
}

function gradient(colours: readonly string[]): string {
  if (colours.length === 1) return colours[0] ?? 'white';
  return `linear-gradient(to right, ${colours.join(', ')})`;
}

/** The share, the paint and the reach of the motion, as the custom properties the styles read. */
function paintStyle(share: number, colours: readonly string[], motion: SliderProps['motion']): CSSProperties {
  const reach = Math.abs(motion?.depth ?? 0) * 0.5;
  return {
    '--slider-share': `${share * 100}%`,
    '--slider-paint': gradient(colours),
    '--slider-band-from': `${Math.max(0, share - reach) * 100}%`,
    '--slider-band-to': `${Math.min(1, share + reach) * 100}%`,
  };
}

const decimalsOf = (step: number) => (step < 1 ? Math.min(2, Math.ceil(-Math.log10(step))) : 0);

/** The one slider: a name, a value and a thin line. A drag anywhere on the row moves it. */
export function Slider({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  unit,
  colours = ['#ffffff'],
  mode = 'fill',
  hideValue = false,
  disabled = false,
  motion,
  onChange,
}: SliderProps) {
  const share = (value - min) / (max - min);
  const style = paintStyle(share, colours, motion);
  const needleRef = useNeedle(motion, share);
  const shown = [value.toFixed(decimalsOf(step)), unit].filter(Boolean).join(' ');
  return (
    <label className={`${styles.slider} ${styles[mode]}`} style={style} data-disabled={disabled}>
      <span className={styles.paint} aria-hidden="true" />
      <span className={styles.ring} aria-hidden="true" />
      {motion ? (
        <>
          <span className={styles.band} aria-hidden="true" />
          <span ref={needleRef} className={styles.needle} aria-hidden="true" />
        </>
      ) : null}
      <span className={styles.text} aria-hidden="true">
        <span>{label}</span>
        {hideValue ? null : <span className={styles.value}>{shown}</span>}
      </span>
      <input className={shared.rangeInput} {...rangeProps({ label, shown, onChange })} min={min} max={max} step={step} value={value} disabled={disabled} />
    </label>
  );
}
