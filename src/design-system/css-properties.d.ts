import 'react';

declare module 'react' {
  /** A component hands a value to its styles through a custom property. */
  interface CSSProperties {
    [property: `--${string}`]: string | number;
  }
}
