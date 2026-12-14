import { useState } from 'react';
import { TextField } from '../../../design-system';

type NameFieldProps = { readonly label: string; readonly value: string; readonly onCommit: (name: string) => void };

/** A name a light or the library keeps. The new name goes out when the person leaves the field, not on each key. */
export function NameField({ label, value, onCommit }: NameFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    const name = (draft ?? value).trim();
    if (name !== '' && name !== value) onCommit(name);
    setDraft(null);
  };
  return <TextField label={label} value={draft ?? value} onChange={setDraft} onCommit={commit} />;
}
