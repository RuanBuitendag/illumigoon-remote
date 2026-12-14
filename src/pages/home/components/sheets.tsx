import { useState } from 'react';
import { Button, Sheet, Stack, Row, Text, TextField } from '../../../design-system';
import { NameField } from './name-field';
import styles from '../home.module.css';
import { readTarget } from './target';
import type { Go, Props } from './view';

export const closeSheet = (go: Go) => () => {
  go({ sheet: null });
};

/** Keep what plays as a scene, and change the scenes of the target: name, take what plays now, delete. */
export function ScenesSheet({ house, actions, view, go }: Props) {
  const reading = readTarget(house, view);
  const roomId = reading.room?.id ?? null;
  const scenes = house.scenes.filter((scene) => scene.roomId === roomId);
  const [name, setName] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Sheet label="Scenes" open={view.sheet === 'scenes'} onClose={closeSheet(go)}>
      <Text kind="title">Keep what plays</Text>
      <div className={styles.inline}>
        <TextField label="Name of the scene" value={name} onChange={setName} />
        <Button
          kind="main"
          disabled={!name.trim()}
          onPress={() => {
            actions.saveScene(name.trim(), { roomId, lightId: null });
            setName('');
            go({ sheet: null });
          }}
        >
          Keep
        </Button>
      </div>
      <Stack gap={1}>
        {scenes.map((scene) => (
          <Stack key={scene.id} gap={3}>
            <Row title={scene.name} selected={open === scene.id} onPress={() => setOpen(open === scene.id ? null : scene.id)} />
            {open === scene.id ? (
              <Stack gap={3}>
                <NameField label="Name" value={scene.name} onCommit={(next) => actions.renameScene(scene, next)} />
                <div className={styles.actions}>
                  <Button onPress={() => actions.updateScene(scene)}>Set to what plays now</Button>
                  <Button onPress={() => actions.deleteScene(scene)}>Delete</Button>
                </div>
              </Stack>
            ) : null}
          </Stack>
        ))}
      </Stack>
    </Sheet>
  );
}

/** Keep the tuned look as a new look in Mine, or its control positions as a preset of the look. */
export function SaveLookSheet({ house, actions, view, go }: Props) {
  const { play } = readTarget(house, view);
  const [name, setName] = useState('');
  const done = () => {
    setName('');
    go({ sheet: null });
  };
  const values = play ? Object.fromEntries(Object.entries(play.animation.params).filter(([key]) => play.look.controls.some((control) => control.id === key))) : {};
  return (
    <Sheet label="Save as a look" open={view.sheet === 'save-look'} onClose={closeSheet(go)}>
      <Text kind="title">Save as a look</Text>
      <TextField label="Name" value={name} onChange={setName} />
      <div className={styles.actions}>
        <Button
          kind="main"
          disabled={!name.trim() || !play}
          onPress={() => {
            if (play) void actions.saveLook(name.trim(), play.animation);
            done();
          }}
        >
          Save as a look
        </Button>
        {play && !play.look.isPatch && play.look.controls.length > 0 ? (
          <Button
            disabled={!name.trim()}
            onPress={() => {
              actions.savePreset(play.look, name.trim(), values);
              done();
            }}
          >
            Save as a preset of {play.look.name}
          </Button>
        ) : null}
      </div>
    </Sheet>
  );
}
