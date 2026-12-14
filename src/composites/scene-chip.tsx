import type { CSSProperties } from 'react';
import { Pressable } from '../design-system';
import styles from './scene-chip.module.css';

type SceneChipProps = {
  readonly name: string;
  /** The colours the scene holds, as one small swatch. Left out for a chip that is an action, such as "Keep". */
  readonly colours?: readonly string[];
  readonly playing?: boolean;
  readonly pressHint: string;
  readonly onPress: () => void;
  readonly onHold?: () => void;
  readonly onHoldEnd?: () => void;
  readonly disabled?: boolean;
};

/** One saved state as a pill: its colours and its name. The one that plays now is filled. */
export function SceneChip({ name, colours, playing = false, pressHint, onPress, onHold, onHoldEnd, disabled = false }: SceneChipProps) {
  const style: CSSProperties | undefined = colours ? { '--scene-chip-paint': `linear-gradient(135deg, ${[...colours, colours[0] ?? 'white'].join(', ')})` } : undefined;
  return (
    <span className={styles.slot}>
      <Pressable hint={pressHint} selected={playing} disabled={disabled} onPress={onPress} {...(onHold ? { onHold } : {})} {...(onHoldEnd ? { onHoldEnd } : {})}>
        <span className={playing ? `${styles.chip} ${styles.playing}` : styles.chip} style={style}>
          {colours ? <span className={styles.swatch} aria-hidden="true" /> : null}
          {name}
        </span>
      </Pressable>
    </span>
  );
}
