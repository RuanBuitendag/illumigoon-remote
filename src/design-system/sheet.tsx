import { useEffect, type ReactNode } from 'react';
import styles from './sheet.module.css';

type SheetProps = {
  readonly label: string;
  readonly open: boolean;
  readonly onClose: () => void;
  readonly children: ReactNode;
};

/** The one overlay: a sheet from the bottom. A tap on the scrim or Escape closes it. */
export function Sheet({ label, open, onClose, children }: SheetProps) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    globalThis.addEventListener('keydown', onKey);
    return () => globalThis.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className={styles.layer}>
      <button type="button" className={styles.scrim} aria-label="Close" onClick={onClose} />
      <section className={styles.sheet} role="dialog" aria-modal="true" aria-label={label}>
        <div className={styles.handle} aria-hidden="true" />
        {children}
      </section>
    </div>
  );
}
