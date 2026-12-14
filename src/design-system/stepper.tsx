import styles from './stepper.module.css';

type StepperProps = {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  readonly unit?: string;
  readonly onChange: (value: number) => void;
};

/** The one whole-number setting: its name, then minus, the value and plus. */
export function Stepper({ label, value, min, max, step = 1, unit, onChange }: StepperProps) {
  return (
    <div className={styles.row} role="group" aria-label={label}>
      <span>{label}</span>
      <span className={styles.controls}>
        <button type="button" className={styles.button} aria-label={`Less ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>
          −
        </button>
        <output className={styles.value}>
          {value}
          {unit ? ` ${unit}` : ''}
        </output>
        <button type="button" className={styles.button} aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>
          +
        </button>
      </span>
    </div>
  );
}
