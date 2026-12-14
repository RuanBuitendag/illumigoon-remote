import { LedStrip, Pressable, type PixelSource } from '../design-system';
import styles from './look-key.module.css';

type LookKeyProps = {
  readonly name: string;
  readonly source: PixelSource | null;
  readonly playing?: boolean;
  /** One short line under the name, such as "Not on Back Left". */
  readonly note?: string;
  readonly pressHint: string;
  readonly onPress: () => void;
  /** Hold to try it; release to go back. */
  readonly onHold?: () => void;
  readonly onHoldEnd?: () => void;
  readonly disabled?: boolean;
};

/** Something that plays, as a live strip with its name. A line travels round the one that plays now. */
export function LookKey({ name, source, playing = false, note, pressHint, onPress, onHold, onHoldEnd, disabled = false }: LookKeyProps) {
  return (
    <Pressable hint={pressHint} selected={playing} disabled={disabled} onPress={onPress} {...(onHold ? { onHold } : {})} {...(onHoldEnd ? { onHoldEnd } : {})}>
      <span className={playing ? `${styles.key} ${styles.playing}` : styles.key}>
        <LedStrip source={source} pixels={30} size="key" label="" />
        <span className={styles.name}>{name}</span>
        {note ? <span className={styles.note}>{note}</span> : null}
      </span>
    </Pressable>
  );
}
