import type { CSSProperties } from 'react';
import styles from './palette-chip.module.css';

type PaletteChipProps = {
  readonly name: string;
  readonly colours: readonly string[];
  readonly selected: boolean;
  readonly onPick: () => void;
};

/** One saved palette as a short gradient with its name. The selected one carries the ring. */
export function PaletteChip({ name, colours, selected, onPick }: PaletteChipProps) {
  const style: CSSProperties = { '--chip-paint': `linear-gradient(to right, ${colours.join(', ')})` };
  return (
    <button type="button" className={styles.chip} style={style} aria-label={`${name} palette`} aria-pressed={selected} onClick={onPick}>
      <span className={styles.swatch} aria-hidden="true" />
      <span className={styles.name}>{name}</span>
    </button>
  );
}
