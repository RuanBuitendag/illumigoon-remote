import { useEffect, useState } from 'react';
import { TargetBar, Toast } from '../../composites';
import { Dock, Text } from '../../design-system';
import { useAppUpdate, useHouse, useNotice, type HouseView } from '../../domain';
import { Build } from './components/build';
import { DayPanel } from './components/day-panel';
import { LooksPanel } from './components/looks-panel';
import { SaveLookSheet, ScenesSheet } from './components/sheets';
import { AddLightSheet, SetupSheet, type AppUpdate, type RunningApp } from './components/setup-sheets';
import { Stage, StageTitle } from './components/stage';
import { TunePanel } from './components/tune-panel';
import { HOUSE, START, type Go, type Panel, type Props, type View } from './components/view';
import styles from './home.module.css';

type HomeProps = {
  /** Where the app opens. */
  readonly start?: Partial<View>;
  /** A new version of the app, when one waits. */
  readonly appUpdate?: AppUpdate | undefined;
  /** The app opens on the room and the panel it had when it closed. */
  readonly remember?: boolean;
};

const MEMORY = 'illumigoon.view';

function remembered(): Partial<View> {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(MEMORY) ?? '{}');
    if (typeof kept !== 'object' || kept === null) return {};
    const { target, panel } = kept as { readonly target?: unknown; readonly panel?: unknown };
    const isPanel = panel === 'looks' || panel === 'tune' || panel === 'day';
    return { ...(typeof target === 'string' ? { target } : {}), ...(isPanel ? { panel } : {}) };
  } catch {
    return {};
  }
}

const PANELS: readonly { readonly value: Panel; readonly name: string }[] = [
  { value: 'looks', name: 'Looks' },
  { value: 'tune', name: 'Tune' },
  { value: 'day', name: 'Day' },
];

/** A room or a light that left the house cannot stay the target. */
function settled(view: View, house: HouseView): View {
  const hasRoom = view.target === HOUSE || house.rooms.some((room) => room.id === view.target);
  if (!hasRoom) return { ...view, target: HOUSE, lightId: null, building: false };
  const hasLight = view.lightId === null || house.lights.some((light) => light.id === view.lightId && light.roomId === view.target);
  return hasLight ? view : { ...view, lightId: null };
}

function Screen(props: Props & { readonly appUpdate?: AppUpdate | undefined; readonly app?: RunningApp | undefined }) {
  const { house, view, go, appUpdate } = props;
  const empty = house.lights.length === 0;
  const marked = Boolean(appUpdate) || Boolean(props.app?.problem) || house.lights.some((light) => light.updateVersion !== null || !light.answering);
  return (
    <>
      <main className={styles.screen}>
        <header className={styles.top}>
          <TargetBar
            label="What the controls change"
            items={[{ value: HOUSE, name: 'House' }, ...house.rooms.map((room) => ({ value: room.id, name: room.name }))]}
            value={view.target}
            onChange={(target) => go({ target, lightId: null, colours: 'bar', composing: false })}
            moreLabel="Setup"
            moreMarked={marked}
            onMore={() => go({ sheet: 'setup' })}
          />
          <StageTitle {...props} />
        </header>
        {empty ? null : (
          <div className={styles.stage}>
            <Stage {...props} />
          </div>
        )}
        {empty ? null : (
          <div className={styles.panel} key={view.panel}>
            {view.panel === 'looks' ? <LooksPanel {...props} /> : null}
            {view.panel === 'tune' ? <TunePanel {...props} /> : null}
            {view.panel === 'day' ? <DayPanel {...props} /> : null}
          </div>
        )}
      </main>
      {empty ? null : (
        <Dock label="Views" items={PANELS} value={view.panel} onChange={(panel) => go({ panel, library: false, colours: 'bar', composing: false })} />
      )}
      <ScenesSheet {...props} />
      <SaveLookSheet {...props} />
      <SetupSheet {...props} />
      <AddLightSheet {...props} />
    </>
  );
}

/**
 * The whole app as one screen. On top: what the controls change, and its lights, live.
 * Under it: what plays (Looks), how it plays (Tune), when it plays (Day).
 */
export function Home({ start = {}, remember = false, appUpdate }: HomeProps) {
  const { view: house, actions, isUnreachable } = useHouse();
  const notice = useNotice();
  const own = useAppUpdate();
  const [wanted, setView] = useState<View>(() => ({ ...START, ...(remember ? remembered() : {}), ...start }));
  useEffect(() => {
    if (remember) localStorage.setItem(MEMORY, JSON.stringify({ target: wanted.target, panel: wanted.panel }));
  }, [remember, wanted.target, wanted.panel]);
  const go: Go = (change) => {
    setView((current) => ({ ...current, ...change }));
  };
  const undo = notice?.undo ? { action: { name: 'Undo', onPress: notice.undo } } : {};
  const toast = notice ? <Toast text={notice.text} {...undo} /> : null;

  if (!house) {
    return (
      <div className={styles.app}>
        <main className={styles.screen}>{isUnreachable ? <Text tone="bad">The app cannot reach its lights. Start it again.</Text> : null}</main>
      </div>
    );
  }
  const props = { house, actions, view: settled(wanted, house), go };
  return (
    <div className={styles.app}>
      {props.view.building ? <Build {...props} /> : <Screen {...props} appUpdate={appUpdate ?? own.waiting} app={own.running} />}
      {toast}
    </div>
  );
}
