import styles from './day-ribbon.module.css';

export type DaySpan = {
  readonly id: string;
  /** Hours from 0 to 24. A span that ends before it starts runs past midnight. */
  readonly from: number;
  readonly to: number;
  /** A CSS background: a colour or a gradient. */
  readonly paint: string;
  /** `hold` draws a hatch, for a time when nothing may change. */
  readonly kind?: 'fill' | 'hold';
  readonly faded?: boolean;
};

type DayRibbonProps = {
  readonly label: string;
  readonly spans: readonly DaySpan[];
  /** The time now, in hours from 0 to 24. */
  readonly now: number;
  /** Leaves out the hours under the band, for a band that has another band with hours under it. */
  readonly bare?: boolean;
};

function pieces(span: DaySpan): readonly { readonly left: number; readonly width: number }[] {
  if (span.to >= span.from) return [{ left: span.from / 24, width: Math.max(0.006, (span.to - span.from) / 24) }];
  return [
    { left: span.from / 24, width: (24 - span.from) / 24 },
    { left: 0, width: span.to / 24 },
  ];
}

/** One day as a band from midnight to midnight, with what happens in it and a mark for now. */
export function DayRibbon({ label, spans, now, bare = false }: DayRibbonProps) {
  return (
    <div className={styles.ribbon} role="img" aria-label={label}>
      <div className={styles.band}>
        {spans.flatMap((span) =>
          pieces(span).map((piece) => (
            <span
              // A span past midnight has two pieces. Each starts at its own place.
              key={`${span.id}-${piece.left}`}
              className={`${styles.span} ${span.kind === 'hold' ? styles.hold : ''} ${span.faded ? styles.faded : ''}`}
              style={{ left: `${piece.left * 100}%`, width: `${piece.width * 100}%`, '--span-paint': span.paint }}
            />
          )),
        )}
        <span className={styles.now} style={{ left: `${(now / 24) * 100}%` }} />
      </div>
      {bare ? null : (
        <div className={styles.hours} aria-hidden="true">
          {[0, 6, 12, 18, 24].map((hour) => (
            <span key={hour}>{String(hour % 24).padStart(2, '0')}</span>
          ))}
        </div>
      )}
    </div>
  );
}
