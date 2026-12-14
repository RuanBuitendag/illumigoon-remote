import styles from './dock.module.css';

type DockProps<T extends string> = {
  readonly label: string;
  readonly items: readonly { readonly value: T; readonly name: string }[];
  readonly value: T;
  readonly onChange: (value: T) => void;
};

/** The one main navigation: a few words at the bottom, in reach of the thumb. */
export function Dock<T extends string>({ label, items, value, onChange }: DockProps<T>) {
  return (
    <nav className={styles.dock} aria-label={label}>
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          className={styles.item}
          aria-current={item.value === value ? 'page' : undefined}
          onClick={() => onChange(item.value)}
        >
          {item.name}
        </button>
      ))}
    </nav>
  );
}
