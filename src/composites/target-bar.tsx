import styles from './target-bar.module.css';

type TargetBarProps<T extends string> = {
  readonly label: string;
  readonly items: readonly { readonly value: T; readonly name: string }[];
  readonly value: T;
  readonly onChange: (value: T) => void;
  readonly moreLabel: string;
  /** A mark on the more key: something behind it needs a look. */
  readonly moreMarked?: boolean;
  readonly onMore: () => void;
};

/** What every control on the screen acts on: the whole thing, or one named part of it. */
export function TargetBar<T extends string>({ label, items, value, onChange, moreLabel, moreMarked = false, onMore }: TargetBarProps<T>) {
  return (
    <div className={styles.bar}>
      <div className={styles.names} role="radiogroup" aria-label={label}>
        {items.map((item) => (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={item.value === value}
            className={styles.name}
            onClick={() => onChange(item.value)}
          >
            {item.name}
          </button>
        ))}
      </div>
      <button type="button" className={styles.more} aria-label={moreLabel} onClick={onMore}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="5" cy="12" r="1.6" />
          <circle cx="12" cy="12" r="1.6" />
          <circle cx="19" cy="12" r="1.6" />
        </svg>
        {moreMarked ? <span className={styles.mark} aria-hidden="true" /> : null}
      </button>
    </div>
  );
}
