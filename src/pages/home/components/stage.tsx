import { useEffect, useState } from 'react';
import { PaletteBar, StripRow } from '../../../composites';
import { Button, LineSlider, PowerButton, Stack, Text, type PixelSource } from '../../../design-system';
import { WHOLE_HOUSE, type LightView, type Play, type RoomView } from '../../../domain';
import styles from '../home.module.css';
import { readTarget, usePlaySource } from './target';
import type { Props } from './view';

const WHITE: PixelSource = (seconds) => {
  const flash = 0.55 + 0.45 * Math.sin(seconds * 9);
  return [255 * flash, 255 * flash, 255 * flash];
};

/** A light flashes for four seconds and stops by itself. */
const FLASH_MS = 4000;

function RoomRow({ house, actions, room, order, go }: Pick<Props, 'house' | 'actions' | 'go'> & { readonly room: RoomView; readonly order: number }) {
  const play = house.plays[room.id];
  const source = usePlaySource(play, order);
  const lights = house.lights.filter((light) => light.roomId === room.id);
  const on = play?.on ?? false;
  return (
    <StripRow
      name={room.name}
      {...(play ? { detail: play.look.audio ? `${play.look.name} ♪` : play.look.name } : {})}
      parts={lights.map((light) => ({ name: light.name, on: light.answering && light.on }))}
      source={source}
      level={levelOf(play)}
      power={{ label: `${room.name} power`, on, onToggle: () => actions.setPower({ roomId: room.id, lightId: null }, !on) }}
      pressHint="Open"
      onPress={() => go({ target: room.id, lightId: null })}
      order={order}
    />
  );
}

type LightRowProps = Pick<Props, 'house' | 'view' | 'go'> & {
  readonly light: LightView;
  readonly order: number;
  readonly finding: boolean;
  readonly onFind: () => void;
};

const choiceOf = (chosen: boolean) => (chosen ? ('chosen' as const) : ('other' as const));
const levelOf = (play: Play | undefined) => (play?.level ?? 100) / 100;

/** How a light row stands to the light the controls act on, and what a press does. */
function choiceOfRow(lightId: string | null, light: LightView) {
  const chosen = lightId === light.id;
  return {
    state: lightId === null ? ('plain' as const) : choiceOf(chosen),
    pressHint: chosen ? 'Back to the whole room' : 'Change only this light. Hold to flash it',
    next: chosen ? null : light.id,
  };
}

function LightRow({ house, light, view, order, go, finding, onFind }: LightRowProps) {
  const play = house.lightPlays[light.id];
  const playing = usePlaySource(play ? { ...play, on: light.on } : null, order);
  const roomLook = house.plays[light.roomId]?.look.id;
  const own = play !== undefined && play.look.id !== roomLook;
  const choice = choiceOfRow(view.lightId, light);
  const strip = finding ? { source: WHITE, level: 1 } : { source: playing, level: levelOf(play) };
  return (
    <StripRow
      name={light.name}
      {...(own ? { detail: play.look.name } : {})}
      {...strip}
      layout="inline"
      state={choice.state}
      {...(light.answering ? {} : { note: 'No answer' })}
      pressHint={choice.pressHint}
      onPress={() => go({ lightId: choice.next })}
      onHold={onFind}
      order={order}
    />
  );
}

function HouseTitle({ house, actions }: Pick<Props, 'house' | 'actions'>) {
  const scene = house.scenes.find((item) => item.roomId === null && item.playing);
  const on = house.rooms.filter((room) => house.plays[room.id]?.on);
  const title = scene?.name ?? (on.length === 0 ? 'All off' : `${on.length} of ${house.rooms.length} on`);
  return (
    <div className={styles.title}>
      <Text kind="headline">{title}</Text>
      <PowerButton label="Whole house power" on={on.length > 0} onToggle={() => actions.setPower(WHOLE_HOUSE, on.length === 0)} />
    </div>
  );
}

/** The name of what plays on the target, with its power. It stays on top while the panel scrolls. */
export function StageTitle({ house, actions, view, go }: Props) {
  const reading = readTarget(house, view);
  if (house.lights.length === 0) {
    return (
      <Stack gap={4} align="start">
        <Text kind="headline">No lights yet</Text>
        <Button kind="main" onPress={() => go({ sheet: 'add-light' })}>
          Add a light
        </Button>
      </Stack>
    );
  }
  if (!reading.room) return <HouseTitle house={house} actions={actions} />;
  const { room, play, lock } = reading;
  const on = play?.on ?? false;
  return (
    <div className={styles.title}>
      <Stack gap={1}>
        <Text kind="headline">{play?.look.name ?? room.name}</Text>
        {lock ? (
          <Text kind="caption" tone="attention">
            {lock.isMine ? `You hold it until ${lock.until}` : `Locked until ${lock.until}`}
          </Text>
        ) : null}
      </Stack>
      <PowerButton label={`${reading.name} power`} on={on} disabled={reading.locked} onToggle={() => actions.setPower(reading.target, !on)} />
    </div>
  );
}

function useFinding(find: (lightId: string, isOn: boolean) => void) {
  const [finding, setFinding] = useState<string | null>(null);
  useEffect(() => {
    if (finding === null) return undefined;
    const timer = setTimeout(() => {
      setFinding(null);
    }, FLASH_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [finding]);
  return {
    finding,
    start: (lightId: string) => {
      find(lightId, true);
      setFinding(lightId);
    },
  };
}

function RoomStage({ house, actions, view, go }: Props) {
  const reading = readTarget(house, view);
  const { finding, start } = useFinding(actions.find);
  const { play } = reading;
  const lights = house.lights.filter((light) => light.roomId === reading.room?.id);
  const control = play?.look.colourControls[0];
  return (
    <Stack gap={3}>
      <Stack gap={1}>
        {lights.map((light, index) => (
          <LightRow key={light.id} house={house} light={light} view={view} order={index} go={go} finding={finding === light.id} onFind={() => start(light.id)} />
        ))}
      </Stack>
      <LineSlider
        label={`${reading.name} level`}
        value={play?.level ?? 0}
        unit="%"
        disabled={reading.locked}
        onChange={(level) => actions.setLevel(reading.target, level)}
      />
      {play && control && view.colours === 'bar' ? (
        <PaletteBar
          label="The colours. Change them"
          colours={play.coloursBy[control.id] ?? play.colours}
          onPress={() => go({ panel: 'tune', colours: control.isSingle ? 'single' : 'palettes', colourControl: null })}
        />
      ) : null}
    </Stack>
  );
}

/** The one thing every screen is about: the lights of the target, live. A tap on a strip narrows the target. */
export function Stage(props: Props) {
  const { house, actions, view, go } = props;
  if (readTarget(house, view).room) return <RoomStage {...props} />;
  return (
    <Stack gap={3}>
      {house.rooms.map((room, index) => (
        <RoomRow key={room.id} house={house} actions={actions} room={room} order={index} go={go} />
      ))}
    </Stack>
  );
}
