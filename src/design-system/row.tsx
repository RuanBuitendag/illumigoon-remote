import type { ReactNode } from 'react';
import { Pressable } from './pressable';
import styles from './row.module.css';

type RowProps = {
  readonly title: string;
  /** What the row holds now, on the right: "Off", "2", "Crossfade". */
  readonly value?: string;
  /** A line under the title. */
  readonly detail?: string;
  /** Something on the left, such as a strip or a colour bar. */
  readonly leading?: ReactNode;
  readonly onPress: () => void;
  readonly onHold?: () => void;
  readonly onHoldEnd?: () => void;
  readonly selected?: boolean;
};

/** The one list row: a title, an optional line under it, and what it holds now on the right. */
export function Row({ title, value, detail, leading, onPress, onHold, onHoldEnd, selected = false }: RowProps) {
  return (
    <Pressable onPress={onPress} {...(onHold ? { onHold } : {})} {...(onHoldEnd ? { onHoldEnd } : {})} selected={selected}>
      <span className={`${styles.row} ${selected ? styles.selected : ''}`}>
        {leading ? <span className={styles.leading}>{leading}</span> : null}
        <span className={styles.text}>
          <span className={styles.title}>{title}</span>
          {detail ? <span className={styles.detail}>{detail}</span> : null}
        </span>
        {value ? <span className={styles.value}>{value}</span> : null}
      </span>
    </Pressable>
  );
}
