import { PaletteBar } from '../../../composites';
import { Button, Choice, Row, Scope, Slider, Stack, Stepper, Switch, Text } from '../../../design-system';
import { controlValue, useSound, type Control, type HouseView, type LightView, type LookView, type Play, type Target } from '../../../domain';
import styles from '../home.module.css';
import { Colours } from './colours';
import { paintOf, readTarget } from './target';
import type { Go, Props } from './view';

function ControlInput({ control, value, onChange }: { readonly control: Control; readonly value: number; readonly onChange: (value: number) => void }) {
  if (control.kind === 'toggle') return <Switch label={control.name} on={value > 0} onChange={(on) => onChange(on ? 1 : 0)} />;
  if (control.kind === 'stepper') return <Stepper label={control.name} value={value} min={control.min} max={control.max} onChange={onChange} />;
  if (control.kind === 'select') {
    const options = (control.options ?? []).map((name, index) => ({ value: String(control.min + index), name }));
    return <Choice label={control.name} options={options} value={String(value)} onChange={(next) => onChange(Number(next))} />;
  }
  const unit = control.unit ? { unit: control.unit } : {};
  return <Slider label={control.name} value={value} min={control.min} max={control.max} step={control.step} {...unit} onChange={onChange} />;
}

/** With the whole house as the target there is no one look to tune, so Tune lists the rooms. */
function RoomList({ house, go }: { readonly house: HouseView; readonly go: Go }) {
  return (
    <Stack gap={1}>
      {house.rooms.map((room) => {
        const play = house.plays[room.id];
        return (
          <Row
            key={room.id}
            title={room.name}
            detail={play?.look.name ?? ''}
            leading={<span className={styles.swatch} style={{ background: paintOf(play?.colours ?? []) }} />}
            onPress={() => go({ target: room.id, lightId: null })}
          />
        );
      })}
    </Stack>
  );
}

/** What the room hears, from the light that leads it. The stream runs only while this shows. */
function Heard({ lightId }: { readonly lightId: string | null }) {
  const level = useSound(lightId);
  return (
    <div className={styles.heard}>
      <Text kind="label" tone="muted">
        Hears
      </Text>
      <Scope wave={() => level() * 2 - 1} />
    </div>
  );
}

/** The preset whose positions the look holds now. */
function presetNow(look: LookView, play: Play) {
  const now = Object.fromEntries(look.controls.map((control) => [control.id, controlValue(control, play.values[control.id] ?? control.initial)]));
  return look.presets.find((preset) => Object.entries(preset.values).every(([id, value]) => JSON.stringify(now[id]) === JSON.stringify(value)));
}

/** How the look plays on the target: its colours and its few named controls. */
export function TunePanel({ house, actions, view, go }: Props) {
  const reading = readTarget(house, view);
  const { room, play, target } = reading;
  if (!room || !play) return <RoomList house={house} go={go} />;
  const { look } = play;
  const colourControl = look.colourControls.find((control) => control.id === view.colourControl) ?? look.colourControls[0];
  if (view.colours !== 'bar' && colourControl) {
    return (
      <Colours
        colours={play.coloursBy[colourControl.id] ?? play.colours}
        palettes={house.palettes}
        step={view.colours}
        isSingle={colourControl.isSingle}
        onStep={(colours) => go({ colours })}
        onChange={(colours) => actions.setColours(target, look, colourControl, colours)}
        onKeep={(colours) => actions.keepPalette(`${look.name} colours`, colours)}
      />
    );
  }
  return <TuneBody house={house} actions={actions} go={go} play={play} target={target} lights={reading.lights} />;
}

type BodyProps = Pick<Props, 'house' | 'actions' | 'go'> & { readonly play: Play; readonly target: Target; readonly lights: readonly LightView[] };

type PresetProps = Pick<BodyProps, 'actions' | 'play' | 'target'>;

function PresetChoice({ actions, play, target }: PresetProps) {
  const { look } = play;
  if (look.presets.length === 0) return null;
  return (
    <Choice
      label="Presets"
      layout="row"
      options={look.presets.map((item) => ({ value: item.id, name: item.name }))}
      value={presetNow(look, play)?.id ?? null}
      onChange={(id) => {
        const preset = look.presets.find((item) => item.id === id);
        if (preset) actions.applyPreset(target, look, preset);
      }}
    />
  );
}

/** The light whose microphone the room follows. */
function leaderOf(lights: readonly LightView[]): string | null {
  const answering = lights.filter((light) => light.answering);
  return (answering.find((light) => light.leads) ?? answering[0])?.id ?? null;
}

function TuneBody({ house, actions, go, play, target, lights }: BodyProps) {
  const { look } = play;
  const saved = house.looks.find((item) => item.id === look.id);
  /** A look that changed from the one the household keeps, or that only the light holds, is worth a save. */
  const tuned = saved === undefined || JSON.stringify(saved.animation) !== JSON.stringify(play.animation);
  const canBuild = look.isPatch && lights.some((light) => light.answering && light.playsPatches);
  return (
    <Stack gap={4}>
      {look.audio ? <Heard lightId={leaderOf(lights)} /> : null}
      <PresetChoice actions={actions} play={play} target={target} />
      {look.colourControls.slice(1).map((control) => (
        <Stack key={control.id} gap={1}>
          <Text kind="label" tone="muted">
            {control.name}
          </Text>
          <PaletteBar
            label={`${control.name}. Change them`}
            colours={play.coloursBy[control.id] ?? []}
            onPress={() => go({ colours: control.isSingle ? 'single' : 'palettes', colourControl: control.id })}
          />
        </Stack>
      ))}
      <Stack gap={3}>
        {look.controls.map((control) => (
          <ControlInput
            key={control.id}
            control={control}
            value={play.values[control.id] ?? control.initial}
            onChange={(value) => actions.setValue(target, look, control, value)}
          />
        ))}
      </Stack>
      <div className={styles.actions}>
        {canBuild ? <Button onPress={() => go({ building: true })}>Layers</Button> : null}
        {tuned ? <Button onPress={() => go({ sheet: 'save-look' })}>Save as a look</Button> : null}
      </div>
    </Stack>
  );
}
