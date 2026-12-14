import type { CSSProperties } from 'react';
import styles from './palette-bar.module.css';

type PaletteBarProps = {
  readonly label: string;
  readonly colours: readonly string[];
  readonly onPress: () => void;
};

/** The colours in use, as one wide bar. A press opens the ways to change them. */
export function PaletteBar({ label, colours, onPress }: PaletteBarProps) {
  const style: CSSProperties = { '--palette-bar-paint': `linear-gradient(to right, ${colours.join(', ')})` };
  return <button type="button" className={styles.bar} style={style} aria-label={label} onClick={onPress} />;
}
