import { useState } from 'react';
import { EventRow } from '../../../composites';
import { Button, Choice, DayRibbon, Stack, Switch, Text, TextField, type DaySpan } from '../../../design-system';
import type { HouseActions, HouseView, RoomView, SceneView } from '../../../domain';
import styles from '../home.module.css';
import { listNames, paintOf, readTarget } from './target';
import type { Props } from './view';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TIMERS = [15, 30, 60, 120].map((minutes) => ({ value: String(minutes), name: minutes < 60 ? `${minutes} min` : `${minutes / 60} h` }));
const KINDS = [
  { value: 'on', name: 'On' },
  { value: 'off', name: 'Off' },
  { value: 'between', name: 'On between' },
  { value: 'lock', name: 'Lock' },
] as const;
type Kind = (typeof KINDS)[number]['value'];

function hours(time: string): number {
  const [hour = '0', minute = '0'] = time.split(':');
  return Number(hour) + Number(minute) / 60;
}

function daysText(days: readonly number[]): string {
  if (days.length === 7) return 'Every day';
  if (days.join(',') === '1,2,3,4,5') return 'Weekdays';
  if (days.join(',') === '0,6') return 'Weekends';
  return days.map((day) => DAYS[day]).join(' ');
}

/** A room whose lights keep times. The lights of some rooms run software that keeps none. */
const keepsTimes = (house: HouseView, roomId: string) => house.lights.some((light) => light.roomId === roomId && light.keepsSchedules);

/** Everything that happens to one room in a day, on one line. */
function spansOf(house: HouseView, room: RoomView, now: number): readonly DaySpan[] {
  const today = new Date(house.now).getDay();
  const schedules = house.schedules
    .filter((schedule) => schedule.roomId === room.id && schedule.days.includes(today))
    .map((schedule): DaySpan => {
      const from = hours(schedule.at);
      const to = schedule.until === null ? from + 0.3 : hours(schedule.until);
      return { id: schedule.id, from, to, paint: schedule.kind === 'off' ? 'var(--color-text-faint)' : paintOf(schedule.colours), faded: schedule.paused };
    });
  const timer = house.timers[room.id];
  const colours = house.plays[room.id]?.colours ?? ['#ffffff'];
  const lock = house.locks[room.id];
  const timerEnd = timer ? now + (timer.endsAt - house.now) / 3_600_000 : 0;
  return [
    ...schedules,
    ...(timer ? [{ id: 'timer', from: now, to: Math.min(24, timerEnd), paint: `linear-gradient(to right, ${[...colours, 'transparent'].join(', ')})` }] : []),
    ...(lock ? [{ id: 'lock', from: now, to: hours(lock.until), paint: '', kind: 'hold' as const }] : []),
  ];
}

type ComposerProps = { readonly house: HouseView; readonly actions: HouseActions; readonly rooms: readonly RoomView[]; readonly onDone: () => void };

type TimesProps = {
  readonly kind: Kind;
  readonly nightly: boolean;
  readonly at: string;
  readonly until: string;
  readonly onAt: (time: string) => void;
  readonly onUntil: (time: string) => void;
};

function TimeFields({ kind, nightly, at, until, onAt, onUntil }: TimesProps) {
  const hasStart = kind !== 'lock' || nightly;
  const hasEnd = kind === 'between' || kind === 'lock';
  return (
    <div className={styles.times}>
      {hasStart ? <TextField label={hasEnd ? 'From' : 'At'} type="time" value={at} onChange={onAt} /> : null}
      {hasEnd ? <TextField label="Until" type="time" value={until} onChange={onUntil} /> : null}
    </div>
  );
}

type SceneChoiceProps = { readonly scenes: readonly SceneView[]; readonly sceneId: string | null; readonly onChange: (id: string | null) => void };

function SceneChoice({ scenes, sceneId, onChange }: SceneChoiceProps) {
  if (scenes.length === 0) return null;
  return (
    <Choice
      label="Scene"
      layout="row"
      options={scenes.map((scene) => ({ value: scene.id, name: scene.name }))}
      value={sceneId}
      onChange={(id) => onChange(id === sceneId ? null : id)}
    />
  );
}

const DAY_OPTIONS = DAYS.map((name, index) => ({ value: String(index), name }));
const EVERY_DAY = DAY_OPTIONS.map((day) => day.value);

const firstRoom = (rooms: readonly RoomView[]) => rooms[0]?.id ?? '';

function Composer({ house, actions, rooms, onDone }: ComposerProps) {
  // The first room until the person picks one: the rooms can come after the form opens.
  const [picked, setRoomId] = useState<string | null>(null);
  const roomId = picked ?? firstRoom(rooms);
  const canKeep = keepsTimes(house, roomId);
  const [chosen, setKind] = useState<Kind>('on');
  const kind = canKeep ? chosen : 'lock';
  const isLock = kind === 'lock';
  const [at, setAt] = useState('18:00');
  const [until, setUntil] = useState('23:00');
  const [days, setDays] = useState<readonly string[]>(EVERY_DAY);
  const [sceneId, setSceneId] = useState<string | null>(null);
  const [nightly, setNightly] = useState(false);
  const [password, setPassword] = useState('');
  const scenes = house.scenes.filter((scene) => scene.scene.lights.some((light) => light.room === roomId));
  const save = () => {
    if (kind === 'lock') {
      if (nightly) actions.lockNightly(roomId, { start: at, end: until }, password);
      else actions.lock(roomId, until, password);
    } else {
      const scene = scenes.find((item) => item.id === sceneId) ?? null;
      actions.addSchedule({ roomId, kind, at, until, days: days.map(Number).toSorted((a, b) => a - b), look: null, scene });
    }
    onDone();
  };
  const ready = isLock ? password !== '' : days.length > 0;
  return (
    <Stack gap={4}>
      {canKeep ? <Choice label="What happens" options={KINDS} value={kind} onChange={setKind} /> : null}
      {rooms.length > 1 ? <Choice label="Room" layout="row" options={rooms.map((room) => ({ value: room.id, name: room.name }))} value={roomId} onChange={setRoomId} /> : null}
      <TimeFields kind={kind} nightly={nightly} at={at} until={until} onAt={setAt} onUntil={setUntil} />
      {isLock ? (
        <>
          <Switch label="Every night" on={nightly} onChange={setNightly} />
          <TextField label="Password of the house" type="password" value={password} onChange={setPassword} />
        </>
      ) : (
        <Choice label="Days" options={DAY_OPTIONS} value={days} onChange={(day) => setDays(days.includes(day) ? days.filter((item) => item !== day) : [...days, day])} />
      )}
      {kind === 'on' || kind === 'between' ? <SceneChoice scenes={scenes} sceneId={sceneId} onChange={setSceneId} /> : null}
      <div className={styles.actions}>
        <Button kind="main" disabled={!ready} onPress={save}>
          {isLock ? 'Lock' : 'Save'}
        </Button>
        <Button onPress={onDone}>Cancel</Button>
      </div>
    </Stack>
  );
}

type LockRowsProps = Pick<Props, 'house' | 'actions'> & { readonly room: RoomView; readonly many: boolean };

/** The locks of a room. A lock of another app ends only with the password of the house. */
function LockRows({ house, actions, room, many }: LockRowsProps) {
  const [password, setPassword] = useState<string | null>(null);
  const lock = house.locks[room.id];
  const nightly = house.nightly[room.id];
  const where = many ? room.name : '';
  const whereDetail = where ? { detail: where } : {};
  return (
    <>
      {lock ? (
        <EventRow
          when={`Until ${lock.until}`}
          what={lock.isMine ? 'Locked by you' : 'Locked'}
          {...whereDetail}
          actions={[{ name: 'Take back', onPress: () => (lock.isMine ? actions.unlock(room.id) : setPassword('')) }]}
        />
      ) : null}
      {password === null ? null : (
        <div className={styles.inline}>
          <TextField label="Password of the house" type="password" value={password} onChange={setPassword} />
          <Button
            kind="main"
            disabled={password === ''}
            onPress={() => {
              actions.takeLock(room.id, password);
              setPassword(null);
            }}
          >
            Take back
          </Button>
        </div>
      )}
      {nightly ? (
        <EventRow
          when={`${nightly.start} to ${nightly.end}`}
          what="Locked"
          detail={[where, 'Every night'].filter(Boolean).join(', ')}
          actions={[{ name: 'Remove', onPress: () => actions.lockNightly(room.id, null, '') }]}
        />
      ) : null}
    </>
  );
}

/** When things play: the day of each room on one line, and every time that is set. */
export function DayPanel({ house, actions, view, go }: Props) {
  const reading = readTarget(house, view);
  const date = new Date(house.now);
  const now = date.getHours() + date.getMinutes() / 60;
  const many = reading.rooms.length > 1;
  const keepers = reading.rooms.filter((room) => keepsTimes(house, room.id));
  const others = reading.rooms.filter((room) => !keepers.includes(room));
  const timers = keepers.map((room) => house.timers[room.id]?.minutes);
  const timer = timers.length > 0 && timers.every((minutes) => minutes !== undefined && minutes === timers[0]) ? String(timers[0]) : null;
  const schedules = house.schedules.filter((schedule) => reading.rooms.some((room) => room.id === schedule.roomId));
  const setTimers = (minutes: number | null) => {
    for (const room of keepers) actions.setTimer(room.id, minutes);
  };

  if (view.composing) return <Composer house={house} actions={actions} rooms={reading.rooms} onDone={() => go({ composing: false })} />;

  return (
    <Stack gap={6}>
      <Stack gap={3}>
        {keepers.map((room, index) => (
          <Stack key={room.id} gap={1}>
            {many ? (
              <Text kind="caption" tone="muted">
                {room.name}
              </Text>
            ) : null}
            <DayRibbon label={`Today in ${room.name}`} spans={spansOf(house, room, now)} now={now} bare={index < keepers.length - 1} />
          </Stack>
        ))}
        {others.length > 0 ? <Text tone="muted">The lights of {listNames(others.map((room) => room.name))} keep no times.</Text> : null}
      </Stack>
      {keepers.length > 0 ? (
        <Stack gap={2}>
          <Text kind="label" tone="muted">
            Off in
          </Text>
          <Choice label="Off in" layout="row" options={TIMERS} value={timer} onChange={(value) => setTimers(value === timer ? null : Number(value))} />
        </Stack>
      ) : null}
      <Stack gap={1}>
        {reading.rooms.map((room) => (
          <LockRows key={room.id} house={house} actions={actions} room={room} many={many} />
        ))}
        {schedules.map((schedule) => (
          <EventRow
            key={`${schedule.roomId}/${schedule.id}`}
            when={schedule.until === null ? schedule.at : `${schedule.at} to ${schedule.until}`}
            what={schedule.what}
            detail={[many ? schedule.roomId : '', daysText(schedule.days)].filter(Boolean).join(', ')}
            faded={schedule.paused}
            actions={[
              { name: schedule.paused ? 'Resume' : 'Pause', onPress: () => actions.toggleSchedule(schedule) },
              { name: 'Remove', onPress: () => actions.removeSchedule(schedule) },
            ]}
          />
        ))}
      </Stack>
      <div className={styles.actions}>
        <Button onPress={() => go({ composing: true })}>{keepers.length > 0 ? 'Add a time' : 'Lock'}</Button>
      </div>
    </Stack>
  );
}
