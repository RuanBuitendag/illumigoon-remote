import styles from './toast.module.css';

type ToastProps = {
  readonly text: string;
  readonly action?: { readonly name: string; readonly onPress: () => void };
};

/** What the app did a moment ago, with one way to take it back. */
export function Toast({ text, action }: ToastProps) {
  return (
    <div className={styles.toast} role="status">
      <span className={styles.text}>{text}</span>
      {action ? (
        <button type="button" className={styles.action} onClick={action.onPress}>
          {action.name}
        </button>
      ) : null}
    </div>
  );
}
