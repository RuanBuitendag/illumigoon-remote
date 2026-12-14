import type { CSSProperties } from 'react';
import { LedStrip, PowerButton, Pressable, type PixelSource } from '../design-system';
import styles from './strip-row.module.css';

type StripRowProps = {
  readonly name: string;
  /** What it plays, beside the name. */
  readonly detail?: string;
  /** The named parts under the strip. A part that is on shows bright. */
  readonly parts?: readonly { readonly name: string; readonly on: boolean }[];
  readonly source: PixelSource | null;
  /** 0 to 1. */
  readonly level?: number;
  readonly size?: 'stage' | 'lane';
  /** `inline` puts the name beside the strip, for a list of many. */
  readonly layout?: 'stacked' | 'inline';
  /** `chosen` is the one the controls act on; `other` steps back because another row is chosen. */
  readonly state?: 'plain' | 'chosen' | 'other';
  /** Shown in place of the strip, when there is no strip to show: "No answer". */
  readonly note?: string;
  readonly power?: { readonly label: string; readonly on: boolean; readonly onToggle: () => void };
  readonly pressHint: string;
  readonly onPress: () => void;
  readonly onHold?: () => void;
  readonly onHoldEnd?: () => void;
  /** The place in a list, so rows enter one after the other. */
  readonly order?: number;
};

function StripBody({ name, detail, parts, source, level = 1, size = 'stage', layout = 'stacked', note, power }: StripRowProps) {
  return (
    <span className={layout === 'inline' ? `${styles.body} ${styles.inline}` : styles.body}>
      <span className={power ? `${styles.head} ${styles.withPower}` : styles.head}>
        <span className={styles.name}>{name}</span>
        {detail ? <span className={styles.detail}>{detail}</span> : null}
      </span>
      {note ? <span className={styles.note}>{note}</span> : <LedStrip source={source} level={level} size={size} label="" />}
      {parts ? (
        <span className={styles.parts}>
          {parts.map((part) => (
            <span key={part.name} className={part.on ? styles.partOn : styles.part}>
              {part.name}
            </span>
          ))}
        </span>
      ) : null}
    </span>
  );
}

/** One light, room or layer as its live strip, with its name. The strip is the thing you press. */
export function StripRow(props: StripRowProps) {
  const { state = 'plain', power, pressHint, onPress, onHold, onHoldEnd, order = 0 } = props;
  const style: CSSProperties = { '--strip-row-order': order };
  return (
    <div className={state === 'other' ? `${styles.row} ${styles.other}` : styles.row} style={style}>
      <Pressable hint={pressHint} selected={state === 'chosen'} onPress={onPress} {...(onHold ? { onHold } : {})} {...(onHoldEnd ? { onHoldEnd } : {})}>
        <StripBody {...props} />
      </Pressable>
      {power ? (
        <span className={styles.power}>
          <PowerButton label={power.label} on={power.on} onToggle={power.onToggle} />
        </span>
      ) : null}
    </div>
  );
}
