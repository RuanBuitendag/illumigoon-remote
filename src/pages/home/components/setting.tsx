import { useMemo } from 'react';
import { MotionSlider, MoverChip } from '../../../composites';
import { Button, Slider, Stack, Switch, Text } from '../../../design-system';
import { LIMITS, MODULATOR_NODES, SOURCES, fakeBeat, findNode, moverWave, type CatalogParameter, type EditLink, type PatchEdit } from '../../../domain';
import styles from '../home.module.css';

/** The things that can move a number, each drawn as the motion it gives. */
const MOVERS: readonly { readonly kind: string; readonly wave: (seconds: number) => number }[] = [
  { kind: 'lfo', wave: (seconds) => Math.sin(seconds * Math.PI * 2) },
  { kind: 'periodic', wave: (seconds) => (seconds % 1) * 2 - 1 },
  { kind: 'beat', wave: (seconds) => fakeBeat(seconds) * 2 - 1 },
  { kind: 'audio_band', wave: (seconds) => Math.sin(seconds * 9) * Math.sin(seconds * 1.7) * (0.4 + 0.6 * fakeBeat(seconds)) },
  { kind: 'envelope', wave: (seconds) => Math.exp(-((seconds * 0.9) % 1) * 3) * 2 - 1 },
  { kind: 'macro', wave: () => 0 },
];

/** How many settings of a mover show under a number. The rest are in Mix, under Movers. */
const SHOWN_SETTINGS = 2;

export type SettingParameter = Pick<CatalogParameter, 'label' | 'min' | 'max'> & { readonly unit?: string };

type Props = {
  readonly editor: PatchEdit;
  /** Where the number lives in the look. Null for a number nothing can move. */
  readonly target: string | null;
  readonly parameter: SettingParameter;
  readonly value: number;
  readonly onChange: (value: number) => void;
  /** The one number whose motion is open, so the screen never shows two. */
  readonly open: string | null;
  readonly onOpen: (target: string | null) => void;
};

export function stepOf(parameter: SettingParameter): number {
  const whole = Number.isInteger(parameter.min) && Number.isInteger(parameter.max) && parameter.max - parameter.min >= 4;
  return whole ? 1 : (parameter.max - parameter.min) / 100;
}

type OfferProps = Pick<Props, 'editor' | 'target'> & { readonly label: string };

/** The movers to pick from, for a number that nothing moves yet. */
function MoverOffer({ editor, target, label }: OfferProps) {
  const { patch } = editor;
  const full = patch.movers.length >= LIMITS.modulators || patch.links.length >= LIMITS.rows;
  if (full) return <Text tone="bad">This look holds all the movers a light can play.</Text>;
  return (
    <div className={styles.movers}>
      {MOVERS.map((item) => (
        <MoverChip
          key={item.kind}
          name={SOURCES[item.kind] ?? item.kind}
          wave={item.wave}
          pressHint={`Tap to move ${label} with it`}
          onPress={() => target && editor.moveWith(item.kind, target)}
        />
      ))}
    </div>
  );
}

type LinkProps = { readonly editor: PatchEdit; readonly link: EditLink };

/** One mover of a number: how far it moves the number, and its first settings. */
function LinkEditor({ editor, link }: LinkProps) {
  const linked = editor.patch.movers.find((item) => item.id === link.moverId);
  if (!linked) return null;
  const node = findNode(MODULATOR_NODES, linked.kind);
  return (
    <Stack gap={2}>
      <div className={styles.sectionHead}>
        <Text kind="label">Moves with {(SOURCES[linked.kind] ?? node.name).toLowerCase()}</Text>
        <Button kind="text" onPress={() => editor.removeLink(link.id)}>
          Stop
        </Button>
      </div>
      <Slider label="How far" value={Math.round(link.amount * 100)} min={-100} max={100} unit="%" onChange={(amount) => editor.setLinkAmount(link.id, amount / 100)} />
      {node.params.slice(0, SHOWN_SETTINGS).map((setting) => (
        <Slider
          key={setting.key}
          label={setting.label}
          value={linked.settings[setting.key] ?? setting.initial}
          min={setting.min}
          max={setting.max}
          step={stepOf(setting)}
          {...(setting.unit ? { unit: setting.unit } : {})}
          onChange={(next) => editor.setMoverSetting(linked.id, setting.key, next)}
        />
      ))}
    </Stack>
  );
}

/** Puts the number in Tune as a control, or takes it out. */
function ControlSwitch({ editor, target, label }: OfferProps) {
  const { patch } = editor;
  const control = patch.controls.find((item) => item.target === target);
  if (!control && patch.controls.length >= LIMITS.controls) return null;
  return (
    <Switch
      label="A control in Tune"
      on={control?.shown ?? false}
      onChange={() => (control ? editor.toggleControl(control.id) : target && editor.showControl(target, label))}
    />
  );
}

/** One number of the look, with its motion on the slider itself and the way to change that motion under it. */
export function Setting({ editor, target, parameter, value, onChange, open, onOpen }: Props) {
  const { patch } = editor;
  const links = target ? patch.links.filter((link) => link.target === target) : [];
  const first = links[0];
  const mover = patch.movers.find((item) => item.id === first?.moverId);
  const wave = useMemo(() => (mover ? moverWave(mover) : null), [mover]);
  const isOpen = target !== null && open === target;
  return (
    <MotionSlider
      label={parameter.label}
      value={value}
      min={parameter.min}
      max={parameter.max}
      step={stepOf(parameter)}
      {...(parameter.unit ? { unit: parameter.unit } : {})}
      {...(first && wave ? { motion: { depth: first.amount, wave } } : {})}
      {...(target ? { onToggle: () => onOpen(isOpen ? null : target) } : {})}
      open={isOpen}
      onChange={onChange}
    >
      {links.map((link) => (
        <LinkEditor key={link.id} editor={editor} link={link} />
      ))}
      {links.length > 0 ? null : <MoverOffer editor={editor} target={target} label={parameter.label} />}
      <ControlSwitch editor={editor} target={target} label={parameter.label} />
    </MotionSlider>
  );
}
