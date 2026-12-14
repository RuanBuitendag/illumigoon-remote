import styles from './text-field.module.css';

type TextFieldProps = {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** Shown while the field is empty. The label when left out. */
  readonly placeholder?: string;
  readonly multiline?: boolean;
  /** `time` asks for a time of day and gives it as "18:30". */
  readonly type?: 'text' | 'time' | 'password';
  /** The person is done with the field: they left it, or pressed Enter. */
  readonly onCommit?: () => void;
};

/** The one place to type a name or a note. */
export function TextField({ label, value, onChange, placeholder, multiline = false, type = 'text', onCommit }: TextFieldProps) {
  const shared = {
    className: `${styles.field} ${multiline ? styles.multiline : ''}`,
    'aria-label': label,
    placeholder: placeholder ?? label,
    value,
  };
  return multiline ? (
    <textarea {...shared} rows={3} onChange={(event) => onChange(event.currentTarget.value)} />
  ) : (
    <input
      {...shared}
      type={type}
      onChange={(event) => onChange(event.currentTarget.value)}
      onBlur={onCommit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur();
      }}
    />
  );
}
