import { Pressable, Scope, type Wave } from '../design-system';
import styles from './mover-chip.module.css';

type MoverChipProps = {
  readonly name: string;
  readonly wave: Wave;
  readonly selected?: boolean;
  readonly pressHint: string;
  readonly onPress: () => void;
};

/** One thing that can move a number, shown as its own live motion with a name under it. */
export function MoverChip({ name, wave, selected = false, pressHint, onPress }: MoverChipProps) {
  return (
    <span className={styles.slot}>
      <Pressable hint={pressHint} selected={selected} onPress={onPress}>
        <span className={selected ? `${styles.chip} ${styles.selected}` : styles.chip}>
          <Scope wave={wave} />
          <span className={styles.name}>{name}</span>
        </span>
      </Pressable>
    </span>
  );
}
