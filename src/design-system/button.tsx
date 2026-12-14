import type { ReactNode } from 'react';
import styles from './button.module.css';

type ButtonProps = {
  readonly onPress: () => void;
  /** `main` is the one main action of a view; `quiet` is everything else; `text` is a small action inside a row. */
  readonly kind?: 'main' | 'quiet' | 'text';
  readonly disabled?: boolean;
  readonly children: ReactNode;
};

/** The one text button. A view has at most one `main` button. */
export function Button({ onPress, kind = 'quiet', disabled = false, children }: ButtonProps) {
  return (
    <button type="button" className={`${styles.button} ${styles[kind]}`} disabled={disabled} onClick={onPress}>
      {children}
    </button>
  );
}
