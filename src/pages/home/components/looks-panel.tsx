import { useState } from 'react';
import { LookKey, SceneChip } from '../../../composites';
import { Button, Row, SearchField, Stack, Text } from '../../../design-system';
import { LOOK_GROUPS, lightsThatCannot, usePreview, type HouseActions, type LookView } from '../../../domain';
import styles from '../home.module.css';
import { listNames, readTarget, type Reading } from './target';
import type { Props } from './view';

const KEYS = 6;

/** The few looks a person reaches for: what plays, then the last ones played here, then the others. */
function keyLooks(looks: readonly LookView[], playing: readonly string[], recent: readonly string[]): readonly LookView[] {
  const byId = new Map(looks.map((look) => [look.id, look]));
  const ids = [...new Set([...playing, ...recent, ...looks.map((look) => look.id)])];
  return ids.flatMap((id) => byId.get(id) ?? []).slice(0, KEYS);
}

type KeyProps = {
  readonly look: LookView;
  readonly reading: Reading;
  readonly playing: boolean;
  readonly actions: HouseActions;
  readonly order: number;
};

/** One look as a key. Tap plays it on the target; hold tries it until release. */
function Key({ look, reading, playing, actions, order }: KeyProps) {
  const source = usePreview(look.animation, order, reading.play?.colours);
  const skipped = lightsThatCannot(look, reading.lights).map((light) => light.name);
  return (
    <LookKey
      name={look.name}
      source={source}
      playing={playing}
      disabled={reading.locked}
      {...(skipped.length > 0 ? { note: `Not on ${listNames(skipped)}` } : {})}
      pressHint={`Tap to play in ${reading.room ? reading.name : 'the house'}, hold to try`}
      onPress={() => actions.playLook(reading.target, look)}
      onHold={() => actions.tryLook(reading.target, look)}
      onHoldEnd={actions.stopTrying}
    />
  );
}

type ManageProps = { readonly looks: readonly LookView[]; readonly actions: HouseActions };

/** The looks of the household, one by one: copy, send as a file, delete. And the ways to get more. */
function ManageLooks({ looks, actions }: ManageProps) {
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <Stack gap={4}>
      <Stack gap={1}>
        {looks.map((look) => (
          <Stack key={look.id} gap={2}>
            <Row title={look.name} selected={opened === look.id} onPress={() => setOpened(opened === look.id ? null : look.id)} />
            {opened === look.id ? (
              <div className={styles.actions}>
                <Button onPress={() => actions.copyLook(look)}>Copy</Button>
                <Button onPress={() => actions.exportLook(look)}>Send as a file</Button>
                <Button onPress={() => actions.deleteLook(look)}>Delete</Button>
              </div>
            ) : null}
          </Stack>
        ))}
      </Stack>
      <div className={styles.actions}>
        <Button onPress={() => void actions.importLook()}>Add from a file</Button>
        <Button onPress={() => void actions.fetchPublished()}>Get published looks</Button>
      </div>
    </Stack>
  );
}

/** What plays: scenes and looks. Tap plays it on the target; hold tries it until release. */
export function LooksPanel({ house, actions, view, go }: Props) {
  const reading = readTarget(house, view);
  const [query, setQuery] = useState('');
  const [managing, setManaging] = useState(false);
  const scenes = house.scenes.filter((scene) => scene.roomId === (reading.room?.id ?? null));
  const playing = reading.lights.flatMap((light) => house.lightPlays[light.id]?.look.id ?? []);
  const recent = reading.rooms.flatMap((room) => (house.recent[room.id] ?? []).map((look) => look.id));
  /** A look that no light of the target can play has no place here. */
  const playable = house.looks.filter((look) => lightsThatCannot(look, reading.lights).length < Math.max(1, reading.lights.length));
  const shown = playable.filter((look) => look.name.toLowerCase().includes(query.trim().toLowerCase()));
  const key = (look: LookView, order: number) => (
    <Key key={look.id} look={look} reading={reading} playing={playing.includes(look.id)} actions={actions} order={order} />
  );

  return (
    <Stack gap={4}>
      <div className={styles.chips}>
        {scenes.map((scene) => (
          <SceneChip
            key={scene.id}
            name={scene.name}
            colours={scene.colours}
            playing={scene.playing}
            disabled={reading.locked}
            pressHint="Tap to play, hold to try"
            onPress={() => actions.applyScene(scene)}
            onHold={() => actions.tryScene(scene)}
            onHoldEnd={actions.stopTrying}
          />
        ))}
        <SceneChip name="Scenes" pressHint="Keep what plays as a scene, or change a scene" onPress={() => go({ sheet: 'scenes' })} />
      </div>
      {view.library ? (
        <Stack gap={6}>
          <SearchField label="Find a look" value={query} onChange={setQuery} />
          {LOOK_GROUPS.map((group) => {
            const looks = shown.filter((look) => look.group === group);
            if (looks.length === 0 && group !== 'Mine') return null;
            return (
              <section key={group} className={styles.section} aria-label={group}>
                <div className={styles.sectionHead}>
                  <Text kind="label" tone="muted">
                    {group}
                  </Text>
                  {group === 'Mine' ? (
                    <Button kind="text" onPress={() => setManaging(!managing)}>
                      {managing ? 'Done' : 'Manage'}
                    </Button>
                  ) : null}
                </div>
                {group === 'Mine' && managing ? (
                  <ManageLooks looks={looks.filter((look) => look.isMine)} actions={actions} />
                ) : (
                  <div className={styles.keys}>{looks.map((look, order) => key(look, order))}</div>
                )}
              </section>
            );
          })}
          <div className={styles.actions}>
            <Button onPress={() => go({ library: false })}>Fewer looks</Button>
          </div>
        </Stack>
      ) : (
        <>
          <div className={styles.keys}>{keyLooks(playable, playing, recent).map((look, order) => key(look, order))}</div>
          <div className={styles.actions}>
            <Button onPress={() => go({ library: true })}>All {playable.length} looks</Button>
          </div>
        </>
      )}
    </Stack>
  );
}
