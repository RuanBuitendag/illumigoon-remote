import type { ReactNode } from 'react';
import styles from './stack.module.css';

type Gap = 1 | 2 | 3 | 4 | 6 | 8;

type StackProps = {
  readonly direction?: 'column' | 'row';
  readonly gap?: Gap;
  readonly align?: 'start' | 'center' | 'end' | 'stretch';
  readonly justify?: 'start' | 'between' | 'end';
  readonly grow?: boolean;
  readonly children: ReactNode;
};

const ALIGN = { start: 'alignStart', center: 'alignCenter', end: 'alignEnd', stretch: 'alignStretch' } as const;
const JUSTIFY = { start: 'justifyStart', between: 'justifyBetween', end: 'justifyEnd' } as const;

/** The one layout primitive. The parent owns the gap between its children. */
export function Stack({ direction = 'column', gap = 4, align = 'stretch', justify = 'start', grow = false, children }: StackProps) {
  const className = [
    styles.stack,
    styles[direction],
    styles[`gap${gap}`],
    styles[ALIGN[align]],
    styles[JUSTIFY[justify]],
    grow ? styles.grow : '',
  ].join(' ');
  return <div className={className}>{children}</div>;
}
