import type { CSSProperties } from 'react';
import styles from './gradient-ribbon.module.css';

type GradientRibbonProps = {
  /** The colour stops as hex, left to right. */
  readonly colours: readonly string[];
  /** The stop being edited, or null. */
  readonly selected: number | null;
  readonly onSelect: (index: number) => void;
  /** The name of the gradient, for screen readers. */
  readonly label: string;
};

function gradient(colours: readonly string[]): string {
  const stops = colours.map((colour, index) => `${colour} ${((index + 0.5) / colours.length) * 100}%`);
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

/** A wide gradient that glows like light on a wall. Each stop is a handle you tap to edit. */
export function GradientRibbon({ colours, selected, onSelect, label }: GradientRibbonProps) {
  const style: CSSProperties = { '--ribbon-paint': gradient(colours) };
  /** A stop has no identity of its own. Its place is what you edit, so its place is its key. */
  const stops = colours.map((colour, index) => ({ colour, index }));
  return (
    <div className={styles.ribbon} style={style} role="group" aria-label={label}>
      <div className={styles.glow} aria-hidden="true" />
      <div className={styles.band} aria-hidden="true" />
      {stops.map(({ colour, index }) => (
        <button
          key={index}
          type="button"
          className={styles.stop}
          style={{ left: `${((index + 0.5) / colours.length) * 100}%`, background: colour }}
          aria-label={`Colour ${index + 1} of ${colours.length}`}
          aria-pressed={selected === index}
          onClick={() => onSelect(index)}
        />
      ))}
    </div>
  );
}
