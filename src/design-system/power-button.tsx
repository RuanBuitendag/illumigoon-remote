import styles from './power-button.module.css';

type PowerButtonProps = {
  readonly label: string;
  readonly on: boolean;
  readonly onToggle: () => void;
  readonly disabled?: boolean;
};

/** A plain line power symbol. Dim when off; a bright line draws over it when on. */
export function PowerButton({ label, on, onToggle, disabled = false }: PowerButtonProps) {
  return (
    <button
      type="button"
      className={styles.power}
      aria-label={label}
      aria-pressed={on}
      disabled={disabled}
      onClick={onToggle}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3v8" />
        <path d="M6.3 6.8a8 8 0 1 0 11.4 0" />
        <path className={styles.lit} pathLength={1} d="M12 3v8" />
        <path className={styles.lit} pathLength={1} d="M6.3 6.8a8 8 0 1 0 11.4 0" />
      </svg>
    </button>
  );
}
