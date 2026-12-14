import { useMemo, useState } from 'react';
import { Button, Choice, Row, Scope, Slider, Stack, Switch, Text, TextField } from '../../../design-system';
import { LIMITS, MODULATOR_NODES, SOURCES, findNode, moverWave, targetLabel, type EditMover, type PatchEdit } from '../../../domain';
import styles from '../home.module.css';
import { stepOf } from './setting';

const HUES = ['#ff3b3b', '#ffe23b', '#3bff6a', '#3bf0ff', '#3b5bff', '#d23bff', '#ff3b3b'];
const moverOptions = MODULATOR_NODES.map((node) => ({ value: node.id, name: SOURCES[node.id] ?? node.name }));
const PARTS = [
  { value: 'master', name: 'Whole look' },
  { value: 'movers', name: 'Movers' },
  { value: 'controls', name: 'Controls' },
] as const;
type Part = (typeof PARTS)[number]['value'];

type Props = { readonly editor: PatchEdit };
type MixProps = Props & { readonly onReshuffle: () => void };

function MoverRow({ editor, mover, index }: Props & { readonly mover: EditMover; readonly index: number }) {
  const [open, setOpen] = useState(false);
  const wave = useMemo(() => moverWave(mover), [mover]);
  const node = findNode(MODULATOR_NODES, mover.kind);
  const links = editor.patch.links.filter((link) => link.moverId === mover.id);
  const moves = links.map((link) => targetLabel(editor.patch, link.target).toLowerCase()).join(', ');
  return (
    <Stack gap={3}>
      <Row
        title={`${SOURCES[mover.kind] ?? node.name} ${index + 1}`}
        {...(moves ? { detail: `Moves ${moves}` } : {})}
        leading={<Scope wave={wave} />}
        selected={open}
        onPress={() => setOpen(!open)}
      />
      {open ? (
        <div className={styles.nested}>
          {node.params.map((parameter) => (
            <Slider
              key={parameter.key}
              label={parameter.label}
              value={mover.settings[parameter.key] ?? parameter.initial}
              min={parameter.min}
              max={parameter.max}
              step={stepOf(parameter)}
              {...(parameter.unit ? { unit: parameter.unit } : {})}
              onChange={(value) => editor.setMoverSetting(mover.id, parameter.key, value)}
            />
          ))}
          {links.map((link) => (
            <Stack key={link.id} gap={2}>
              <div className={styles.sectionHead}>
                <Text kind="label">{targetLabel(editor.patch, link.target)}</Text>
                <Button kind="text" onPress={() => editor.removeLink(link.id)}>
                  Stop
                </Button>
              </div>
              <Slider label="How far" value={Math.round(link.amount * 100)} min={-100} max={100} unit="%" onChange={(value) => editor.setLinkAmount(link.id, value / 100)} />
            </Stack>
          ))}
          <div className={styles.actions}>
            <Button onPress={() => editor.removeMover(mover.id)}>Remove</Button>
          </div>
        </div>
      ) : null}
    </Stack>
  );
}

/** What belongs to the whole look and to no one layer: its master, every mover, and the controls it gives Tune. */
export function MixPanel({ editor, onReshuffle }: MixProps) {
  const [part, setPart] = useState<Part>('master');
  const { master, movers, controls } = editor.patch;
  return (
    <Stack gap={4}>
      <Choice label="Part of the look" layout="row" options={PARTS} value={part} onChange={setPart} />
      {part === 'master' ? (
        <Stack gap={3}>
          <Slider label="Opacity" value={Math.round(master.opacity * 100)} unit="%" onChange={(value) => editor.setMaster('opacity', value / 100)} />
          <Slider label="Speed" value={master.speed} min={0} max={4} step={0.05} unit="x" onChange={(value) => editor.setMaster('speed', value)} />
          <Slider label="Colour shift" value={master.hueShift} min={0} max={1} step={0.01} mode="pick" colours={HUES} hideValue onChange={(value) => editor.setMaster('hueShift', value)} />
          <div className={styles.actions}>
            <Button onPress={onReshuffle}>Reshuffle</Button>
          </div>
        </Stack>
      ) : null}
      {part === 'movers' ? (
        <Stack gap={3}>
          <Stack gap={1}>
            {movers.map((mover, index) => (
              <MoverRow key={mover.id} editor={editor} mover={mover} index={index} />
            ))}
          </Stack>
          {movers.length < LIMITS.modulators ? (
            <Choice label="A mover to add" options={moverOptions} value={null} onChange={editor.addMover} />
          ) : (
            <Text tone="bad">This look holds all the movers a light can play.</Text>
          )}
        </Stack>
      ) : null}
      {part === 'controls' ? (
        <Stack gap={6}>
          {controls.length === 0 ? <Text tone="muted">Open the motion of a number in a layer, then switch on A control in Tune.</Text> : null}
          {controls.map((control, index) => {
            const [low, high] = control.range ?? [0, 1];
            return (
              <Stack key={control.id} gap={2}>
                <TextField label="Name in Tune" value={control.name} onChange={(name) => editor.renameControl(control.id, name)} />
                <Slider label="From" value={Math.round(low * 100)} unit="%" onChange={(value) => editor.setControlRange(control.id, [Math.min(value / 100, high), high])} />
                <Slider label="To" value={Math.round(high * 100)} unit="%" onChange={(value) => editor.setControlRange(control.id, [low, Math.max(value / 100, low)])} />
                <Switch label="Shown" on={control.shown} onChange={() => editor.toggleControl(control.id)} />
                <div className={styles.actions}>
                  <Button disabled={index === 0} onPress={() => editor.moveControl(control.id, -1)}>
                    Earlier
                  </Button>
                  <Button disabled={index === controls.length - 1} onPress={() => editor.moveControl(control.id, 1)}>
                    Later
                  </Button>
                </div>
              </Stack>
            );
          })}
        </Stack>
      ) : null}
    </Stack>
  );
}
