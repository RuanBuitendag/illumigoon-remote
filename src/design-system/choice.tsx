import styles from './choice.module.css';

type ChoiceProps<T extends string> = {
  readonly label: string;
  readonly options: readonly { readonly value: T; readonly name: string }[];
  /** One value picks one option. A list of values makes each option an on and off pill. */
  readonly value: T | readonly T[] | null;
  readonly onChange: (value: T) => void;
  /** `row` scrolls sideways on one line; `wrap` breaks onto more lines. */
  readonly layout?: 'row' | 'wrap';
};

/** The one way to pick from a few named options: a row of pills, the chosen ones filled. */
export function Choice<T extends string>({ label, options, value, onChange, layout = 'wrap' }: ChoiceProps<T>) {
  const many = Array.isArray(value);
  const chosen = (option: T) => (many ? (value as readonly T[]).includes(option) : option === value);
  const group = { className: `${styles.choice} ${styles[layout]}`, 'aria-label': label };
  const pills = options.map((option) => {
    const pill = { type: 'button', className: styles.option, onClick: () => onChange(option.value) } as const;
    const isChosen = chosen(option.value);
    return many ? (
      <button key={option.value} role="checkbox" aria-checked={isChosen} {...pill}>
        {option.name}
      </button>
    ) : (
      <button key={option.value} role="radio" aria-checked={isChosen} {...pill}>
        {option.name}
      </button>
    );
  });
  return many ? (
    <div role="group" {...group}>
      {pills}
    </div>
  ) : (
    <div role="radiogroup" {...group}>
      {pills}
    </div>
  );
}
