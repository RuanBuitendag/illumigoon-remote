import styles from './size-meter.module.css';

type SizeMeterProps = {
  readonly label: string;
  /** How full, from 0. Above 1 is too much. */
  readonly share: number;
};

/** How much of a fixed space something uses. It turns red when it does not fit. */
export function SizeMeter({ label, share }: SizeMeterProps) {
  const over = share > 1;
  return (
    <div className={styles.meter} role="meter" aria-label={label} aria-valuenow={Math.round(share * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className={over ? `${styles.fill} ${styles.over}` : styles.fill} style={{ width: `${Math.min(1, share) * 100}%` }} />
    </div>
  );
}
