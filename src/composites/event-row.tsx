import { Button } from '../design-system';
import styles from './event-row.module.css';

type EventRowProps = {
  /** When it happens: "06:45", "18:00 to 23:30", "In 30 min". */
  readonly when: string;
  readonly what: string;
  /** A second line: the days, or the room. */
  readonly detail?: string;
  /** It will not happen now, for example a paused schedule. */
  readonly faded?: boolean;
  readonly actions: readonly { readonly name: string; readonly onPress: () => void }[];
};

/** One thing that happens at a time, with the few things a person can do to it. */
export function EventRow({ when, what, detail, faded = false, actions }: EventRowProps) {
  return (
    <div className={styles.row}>
      <span className={faded ? `${styles.text} ${styles.faded}` : styles.text}>
        <span className={styles.when}>{when}</span>
        <span className={styles.what}>{what}</span>
        {detail ? <span className={styles.detail}>{detail}</span> : null}
      </span>
      {actions.map((action) => (
        <Button key={action.name} kind="text" onPress={action.onPress}>
          {action.name}
        </Button>
      ))}
    </div>
  );
}
