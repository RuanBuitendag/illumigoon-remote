import { useRef, type ReactNode } from 'react';
import shared from './shared.module.css';
import styles from './pressable.module.css';

type PressableProps = {
  /** What a tap and a hold do, for a screen reader. It reads this after the text that the surface shows. */
  readonly hint?: string;
  readonly onPress: () => void;
  /** Starts after a 400 ms hold. When set, a press that turned into a hold does not also fire `onPress`. */
  readonly onHold?: () => void;
  /** Fires when a hold ends. Used for "try while held". */
  readonly onHoldEnd?: () => void;
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly children: ReactNode;
};

const HOLD_MS = 400;

/** The one pressable surface: tap, hold, and hold-and-release, with every interaction state. */
export function Pressable({ hint, onPress, onHold, onHoldEnd, selected = false, disabled = false, children }: PressableProps) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false);

  const start = () => {
    held.current = false;
    if (!onHold) return;
    timer.current = globalThis.setTimeout(() => {
      held.current = true;
      onHold();
    }, HOLD_MS);
  };

  const end = () => {
    globalThis.clearTimeout(timer.current);
    if (held.current) onHoldEnd?.();
  };

  const click = () => {
    if (held.current) {
      held.current = false;
      return;
    }
    onPress();
  };

  return (
    <button
      type="button"
      className={styles.pressable}
      aria-pressed={selected}
      disabled={disabled}
      onPointerDown={start}
      onPointerUp={end}
      onPointerLeave={end}
      onPointerCancel={end}
      onContextMenu={(event) => event.preventDefault()}
      onClick={click}
    >
      {children}
      {hint ? <span className={shared.spoken}>{hint}</span> : null}
    </button>
  );
}
