import { useState } from 'react';
import { PaletteChip } from '../../../composites';
import { Button, GradientRibbon, Slider, Stack, Text } from '../../../design-system';
import { hexToHsv, hsvToHex, type Hsv, type Palette } from '../../../domain';
import styles from '../home.module.css';

const HUES = ['#ff3b3b', '#ffe23b', '#3bff6a', '#3bf0ff', '#3b5bff', '#d23bff', '#ff3b3b'];
const MAX_STOPS = 8;

type Props = {
  readonly colours: readonly string[];
  readonly palettes: readonly Palette[];
  /** `palettes` shows other palettes to pick; `single` shows the colours one by one. */
  readonly step: 'palettes' | 'single';
  /** The control holds one colour, not a palette. */
  readonly isSingle?: boolean;
  readonly onStep: (step: 'bar' | 'palettes' | 'single') => void;
  readonly onChange: (colours: readonly string[]) => void;
  readonly onKeep: (colours: readonly string[]) => void;
};

type StopsProps = Pick<Props, 'colours' | 'onChange'> & { readonly stop: number };

function StopSliders({ colours, stop, onChange }: StopsProps) {
  const hex = colours[stop] ?? '#ffffff';
  // Black and white hold no hue, so the sliders keep their own copy. Brightness 0 then keeps the hue it had.
  const [held, setHeld] = useState(() => hexToHsv(hex));
  const current = hsvToHex(held) === hex ? held : hexToHsv(hex);
  const set = (next: Hsv) => {
    setHeld(next);
    onChange(colours.map((colour, at) => (at === stop ? hsvToHex(next) : colour)));
  };
  return (
    <Stack gap={3}>
      <Slider label="Hue" value={current.hue} max={360} mode="pick" colours={HUES} hideValue onChange={(hue) => set({ ...current, hue })} />
      <Slider
        label="Colour"
        value={current.vivid}
        unit="%"
        colours={[hsvToHex({ ...current, vivid: 0 }), hsvToHex({ ...current, vivid: 100 })]}
        onChange={(vivid) => set({ ...current, vivid })}
      />
      <Slider
        label="Brightness"
        value={current.bright}
        unit="%"
        colours={['#000000', hsvToHex({ ...current, bright: 100 })]}
        onChange={(bright) => set({ ...current, bright })}
      />
    </Stack>
  );
}

type StopActionsProps = Pick<Props, 'colours' | 'palettes' | 'onStep' | 'onChange' | 'onKeep'> & {
  readonly isSingle: boolean;
  readonly stop: number | null;
  readonly onRemoved: () => void;
};

function StopActions({ colours, palettes, isSingle, stop, onStep, onChange, onKeep, onRemoved }: StopActionsProps) {
  const kept = palettes.some((palette) => palette.colours.join(',') === colours.join(','));
  const canRemove = !isSingle && stop !== null && colours.length > 2;
  const canAdd = !isSingle && colours.length < MAX_STOPS;
  return (
    <div className={styles.actions}>
      {canRemove ? (
        <Button
          onPress={() => {
            onChange(colours.filter((_colour, at) => at !== stop));
            onRemoved();
          }}
        >
          Remove
        </Button>
      ) : null}
      {canAdd ? <Button onPress={() => onChange([...colours, colours.at(-1) ?? '#ffffff'])}>Add a colour</Button> : null}
      {isSingle || kept ? null : <Button onPress={() => onKeep(colours)}>Keep as a palette</Button>}
      <Button kind="main" onPress={() => onStep('bar')}>
        Done
      </Button>
    </div>
  );
}

function SingleColours(props: Props) {
  const { colours, isSingle = false, onChange } = props;
  const [picked, setPicked] = useState<number | null>(null);
  const stop = isSingle ? 0 : picked;
  return (
    <Stack gap={4}>
      {isSingle ? null : (
        <GradientRibbon colours={colours} selected={stop} onSelect={(index) => setPicked(index === stop ? null : index)} label="The colours now. Tap one to change it" />
      )}
      {stop === null ? null : <StopSliders key={stop} colours={colours} stop={stop} onChange={onChange} />}
      <StopActions {...props} isSingle={isSingle} stop={stop} onRemoved={() => setPicked(null)} />
    </Stack>
  );
}

/** Steps two and three of colour: pick another palette, or change the single colours. */
export function Colours(props: Props) {
  const { colours, palettes, step, onStep, onChange } = props;
  if (step === 'single') return <SingleColours {...props} />;
  const matching = palettes.find((palette) => palette.colours.join(',') === colours.join(','));
  const groups = [...new Set(palettes.map((palette) => palette.group))].toSorted((a, b) => Number(b === matching?.group) - Number(a === matching?.group));
  return (
    <Stack gap={6}>
      <div className={styles.actions}>
        <Button onPress={() => onStep('single')}>Change colours</Button>
        <Button kind="main" onPress={() => onStep('bar')}>
          Done
        </Button>
      </div>
      {groups.map((group) => (
        <section key={group} className={styles.section} aria-label={group}>
          <Text kind="label" tone="muted">
            {group}
          </Text>
          <div className={styles.palettes}>
            {palettes
              .filter((palette) => palette.group === group)
              .map((palette) => (
                <PaletteChip key={palette.id} name={palette.name} colours={palette.colours} selected={palette.id === matching?.id} onPick={() => onChange(palette.colours)} />
              ))}
          </div>
        </section>
      ))}
    </Stack>
  );
}
