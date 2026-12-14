import type { ReactNode } from 'react';
import styles from './text.module.css';

type TextKind = 'display' | 'headline' | 'title' | 'body' | 'label' | 'caption';
type TextTone = 'normal' | 'muted' | 'faint' | 'good' | 'bad' | 'attention';

type TextProps = {
  readonly kind?: TextKind;
  readonly tone?: TextTone;
  readonly numeric?: boolean;
  readonly children: ReactNode;
};

const ELEMENT: Record<TextKind, 'h1' | 'h2' | 'p' | 'span'> = {
  display: 'h1',
  headline: 'h1',
  title: 'h2',
  body: 'p',
  label: 'span',
  caption: 'span',
};

/** The one text component. Kind sets size and weight; tone sets colour. */
export function Text({ kind = 'body', tone = 'normal', numeric = false, children }: TextProps) {
  const Element = ELEMENT[kind];
  const className = [styles.text, styles[kind], styles[tone], numeric ? styles.numeric : ''].join(' ');
  return <Element className={className}>{children}</Element>;
}
