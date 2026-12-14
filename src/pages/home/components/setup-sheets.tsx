import { useEffect, useState } from 'react';
import { Button, Choice, Row, Sheet, Stack, Stepper, Switch, Text, TextField } from '../../../design-system';
import {
  patternOfLights,
  PATTERNS,
  SPREADS,
  type HouseActions,
  type HouseView,
  type LightView,
  type PatternKind,
  type RoomView,
} from '../../../domain';
import styles from '../home.module.css';
import { NameField } from './name-field';
import { closeSheet } from './sheets';
import { listNames } from './target';
import type { Props } from './view';

/** A new version of the app that waits for a restart. */
export type AppUpdate = { readonly version: string; readonly onInstall: () => void };

/** The build of the phone app that runs, and the fault of its last update check. */
export type RunningApp = { readonly version: string; readonly problem: string | null; readonly onCheck: () => void };

type Shared = { readonly house: HouseView; readonly actions: HouseActions };

/** Puts one item one place earlier or later in its list. */
function shifted(ids: readonly string[], id: string, by: number): readonly string[] {
  const index = ids.indexOf(id);
  const other = ids[index + by];
  if (index < 0 || other === undefined) return ids;
  const next = [...ids];
  next[index] = other;
  next[index + by] = id;
  return next;
}

function lightState(light: LightView): string {
  if (!light.answering) return 'No answer';
  return light.updateVersion === null ? '' : 'Update';
}

type LightSetupProps = Shared & { readonly light: LightView; readonly siblings: readonly LightView[] };

function LightSetup({ house, actions, light, siblings }: LightSetupProps) {
  const [open, setOpen] = useState(false);
  const ids = siblings.map((item) => item.id);
  const index = ids.indexOf(light.id);
  const detail = [light.version, light.leads && siblings.length > 1 ? 'Leads the room' : ''].filter(Boolean).join(', ');
  return (
    <Stack gap={3}>
      <Row title={light.name} detail={detail} value={lightState(light)} selected={open} onPress={() => setOpen(!open)} />
      {open ? (
        <Stack gap={3}>
          <NameField label="Name of the light" value={light.name} onCommit={(name) => actions.renameLight(light.id, name)} />
          <Choice
            label="Room"
            layout="row"
            options={house.allRooms.map((room) => ({ value: room.id, name: room.name }))}
            value={light.roomId}
            onChange={(roomId) => actions.moveLight(light.id, roomId)}
          />
          <div className={styles.actions}>
            <Button disabled={index === 0} onPress={() => actions.orderLights(light.roomId, shifted(ids, light.id, -1))}>
              Earlier
            </Button>
            <Button disabled={index === ids.length - 1} onPress={() => actions.orderLights(light.roomId, shifted(ids, light.id, 1))}>
              Later
            </Button>
            {light.updateVersion === null ? null : (
              <Button kind="main" onPress={() => actions.updateLights([light.id])}>
                Update to {light.updateVersion}
              </Button>
            )}
            {light.answering ? <Button onPress={() => actions.restart(light.id)}>Restart</Button> : <Button onPress={() => actions.forget(light.id)}>Forget</Button>}
          </div>
        </Stack>
      ) : null}
    </Stack>
  );
}

function Fade({ house, actions, room }: Shared & { readonly room: RoomView }) {
  const transition = house.transitions[room.id];
  if (!transition) return null;
  return (
    <Stack gap={2}>
      <Text kind="label" tone="muted">
        From one look to the next
      </Text>
      <Choice
        label="How one look changes to the next"
        options={transition.options.map((option) => ({ value: option.id, name: option.name }))}
        value={transition.id}
        onChange={(id) => actions.setTransition(room.id, id, transition.seconds)}
      />
      <Stepper label="Length" value={transition.seconds} min={0} max={10} unit="s" onChange={(seconds) => actions.setTransition(room.id, transition.id, seconds)} />
    </Stack>
  );
}

const PATTERN_NAMES: Readonly<Record<PatternKind, string>> = {
  together: 'In step',
  chase: 'Chase',
  reverse: 'Chase back',
  centre: 'From the middle',
  alternate: 'Every other',
};

const SPREAD_NAMES = { 1: 'Whole', 2: 'Half', 4: 'Quarter' } as const;

/** How the lights of the room run against each other in time, in the order below. */
function Timing({ actions, room, lights }: Pick<Shared, 'actions'> & { readonly room: RoomView; readonly lights: readonly LightView[] }) {
  if (lights.filter((light) => light.playsPatches).length < 2) return null;
  const pattern = patternOfLights(lights);
  const spread = pattern?.spread ?? 1;
  return (
    <Stack gap={2}>
      <Text kind="label" tone="muted">
        Timing
      </Text>
      <Choice
        label="How the lights run against each other"
        options={PATTERNS.map((kind) => ({ value: kind, name: PATTERN_NAMES[kind] }))}
        value={pattern?.kind ?? null}
        onChange={(kind) => actions.setPattern(room.id, { kind, spread })}
      />
      {pattern && pattern.kind !== 'together' ? (
        <>
          <Text kind="label" tone="muted">
            Spread over a cycle
          </Text>
          <Choice
            label="Spread"
            options={SPREADS.map((value) => ({ value: String(value), name: SPREAD_NAMES[value] }))}
            value={String(spread)}
            onChange={(value) => actions.setPattern(room.id, { kind: pattern.kind, spread: SPREADS.find((item) => String(item) === value) ?? 1 })}
          />
        </>
      ) : null}
    </Stack>
  );
}

function RoomSetup({ house, actions, room }: Shared & { readonly room: RoomView }) {
  const [open, setOpen] = useState(false);
  const lights = house.lights.filter((light) => light.roomId === room.id);
  const ids = house.allRooms.map((item) => item.id);
  const index = ids.indexOf(room.id);
  return (
    <Stack gap={3}>
      <Row title={room.name} detail={lights.map((light) => light.name).join(', ')} selected={open} onPress={() => setOpen(!open)} />
      {open ? (
        <div className={styles.nested}>
          <NameField label="Name of the room" value={room.name} onCommit={(name) => actions.renameRoom(room.id, name)} />
          <div className={styles.actions}>
            <Button disabled={index === 0} onPress={() => actions.orderRooms(shifted(ids, room.id, -1))}>
              Earlier
            </Button>
            <Button disabled={index === ids.length - 1} onPress={() => actions.orderRooms(shifted(ids, room.id, 1))}>
              Later
            </Button>
            {lights.length === 0 ? <Button onPress={() => actions.removeRoom(room.id)}>Remove</Button> : null}
          </div>
          <Fade house={house} actions={actions} room={room} />
          <Timing actions={actions} room={room} lights={lights} />
          <Stack gap={1}>
            {lights.map((light) => (
              <LightSetup key={light.id} house={house} actions={actions} light={light} siblings={lights} />
            ))}
          </Stack>
        </div>
      ) : null}
    </Stack>
  );
}

function Notices({ house, actions, appUpdate }: Shared & { readonly appUpdate?: AppUpdate | undefined }) {
  const behind = house.lights.filter((light) => light.answering && light.updateVersion !== null);
  const silent = house.lights.filter((light) => !light.answering);
  return (
    <>
      {appUpdate ? (
        <div className={styles.inline}>
          <Text tone="attention">The app has version {appUpdate.version}</Text>
          <Button kind="main" onPress={appUpdate.onInstall}>
            Restart
          </Button>
        </div>
      ) : null}
      {behind.length > 0 ? (
        <div className={styles.inline}>
          <Text tone="attention">
            {listNames(behind.map((light) => light.name))} {behind.length === 1 ? 'has' : 'have'} an update
          </Text>
          <Button kind="main" onPress={() => actions.updateLights(behind.map((light) => light.id))}>
            Update
          </Button>
        </div>
      ) : null}
      {silent.length > 0 ? (
        <Text tone="bad">
          {listNames(silent.map((light) => light.name))} {silent.length === 1 ? 'does' : 'do'} not answer
        </Text>
      ) : null}
    </>
  );
}

function Version({ app }: { readonly app: RunningApp }) {
  if (app.problem === null) return <Text tone="faint">{app.version}</Text>;
  return (
    <div className={styles.inline}>
      <Text tone="bad">
        {app.version}. The update failed: {app.problem}
      </Text>
      <Button onPress={app.onCheck}>Check again</Button>
    </div>
  );
}

type SetupProps = Props & { readonly appUpdate?: AppUpdate | undefined; readonly app?: RunningApp | undefined };

/** The rare things: rooms, names, order, software and new lights. One sheet behind one key. */
export function SetupSheet({ house, actions, view, go, appUpdate, app }: SetupProps) {
  const [roomName, setRoomName] = useState('');
  return (
    <Sheet label="Setup" open={view.sheet === 'setup'} onClose={closeSheet(go)}>
      <Text kind="title">Setup</Text>
      <Notices house={house} actions={actions} appUpdate={appUpdate} />
      <Stack gap={1}>
        {house.allRooms.map((room) => (
          <RoomSetup key={room.id} house={house} actions={actions} room={room} />
        ))}
      </Stack>
      <div className={styles.inline}>
        <TextField label="A new room" value={roomName} onChange={setRoomName} />
        <Button
          disabled={!roomName.trim()}
          onPress={() => {
            actions.addRoom(roomName.trim());
            setRoomName('');
          }}
        >
          Add
        </Button>
      </div>
      {house.lights.length > 0 ? <Switch label="Lights update by themselves at night" on={house.autoUpdate} onChange={actions.setAutoUpdate} /> : null}
      <div className={styles.actions}>
        <Button onPress={() => go({ sheet: 'add-light' })}>Add a light</Button>
      </div>
      {app ? <Version app={app} /> : null}
    </Sheet>
  );
}

type Found = HouseView['newLights'][number];

/** Name the light a person picked, and put it in a room. */
function NameStep({ house, onAdd }: { readonly house: HouseView; readonly onAdd: (name: string, roomId: string) => void }) {
  const [name, setName] = useState('');
  const [roomId, setRoomId] = useState(house.allRooms[0]?.id ?? '');
  const [newRoom, setNewRoom] = useState('');
  const room = house.allRooms.length === 0 ? newRoom.trim() : roomId;
  return (
    <>
      <TextField label="Name" value={name} onChange={setName} />
      {house.allRooms.length === 0 ? (
        <TextField label="Room" value={newRoom} onChange={setNewRoom} />
      ) : (
        <Choice label="Room" options={house.allRooms.map((item) => ({ value: item.id, name: item.name }))} value={roomId} onChange={setRoomId} />
      )}
      <div className={styles.actions}>
        <Button kind="main" disabled={!name.trim() || room === ''} onPress={() => onAdd(name.trim(), room)}>
          Add to the house
        </Button>
      </div>
    </>
  );
}

/** Find a new light near a light of the house, flash it to be sure, name it and put it in a room. */
export function AddLightSheet({ house, actions, view, go }: Props) {
  const open = view.sheet === 'add-light';
  const [picked, setPicked] = useState<Found | null>(null);
  const [flashing, setFlashing] = useState<string | null>(null);
  const [address, setAddress] = useState('');
  const { search } = actions;
  useEffect(() => {
    if (open) search();
  }, [open, search]);
  const close = () => {
    setPicked(null);
    setFlashing(null);
    go({ sheet: null });
  };
  return (
    <Sheet label="Add a light" open={open} onClose={close}>
      <Text kind="title">Add a light</Text>
      {picked ? (
        <NameStep
          house={house}
          onAdd={(name, roomId) => {
            actions.provision(picked, name, roomId);
            close();
          }}
        />
      ) : (
        <>
          <Stack gap={1}>
            {house.newLights.map((light) => (
              <Row
                key={light.mac}
                title={`New light ${light.mac.slice(-4)}`}
                detail={flashing === light.mac ? 'It flashes white now' : 'Tap to flash it'}
                selected={flashing === light.mac}
                onPress={() => {
                  if (flashing !== null && flashing !== light.mac) actions.flashNew(house.newLights.find((item) => item.mac === flashing) ?? light, false);
                  actions.flashNew(light, flashing !== light.mac);
                  setFlashing(flashing === light.mac ? null : light.mac);
                }}
              />
            ))}
          </Stack>
          {house.newLights.length === 0 ? <Text tone="muted">{house.isSearching ? 'The search runs.' : 'No new light found. Give the light power, then search again.'}</Text> : null}
          <div className={styles.actions}>
            {flashing === null ? null : (
              <Button kind="main" onPress={() => setPicked(house.newLights.find((light) => light.mac === flashing) ?? null)}>
                This is the one
              </Button>
            )}
            <Button disabled={house.isSearching} onPress={search}>
              Search again
            </Button>
          </div>
          <div className={styles.inline}>
            <TextField label="Or its address" placeholder="192.168.1.40" value={address} onChange={setAddress} />
            <Button
              disabled={!address.trim()}
              onPress={() => {
                actions.addByAddress(address.trim());
                setAddress('');
                close();
              }}
            >
              Add
            </Button>
          </div>
        </>
      )}
    </Sheet>
  );
}
