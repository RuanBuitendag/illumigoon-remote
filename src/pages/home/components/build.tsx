import { useEffect, useRef, useState } from 'react';
import { LookKey, SizeMeter, StripRow } from '../../../composites';
import { Button, Choice, Sheet, Stack, Switch, Text, TextField } from '../../../design-system';
import {
  EMITTERS,
  EMITTER_NODES,
  LIMITS,
  animationOfLayer,
  animationOfPart,
  animationOfPatch,
  documentOf,
  fragmentOfPart,
  partOfFragment,
  partOfLayer,
  patchBytes,
  patchOfDocument,
  usePatchEdit,
  usePreview,
  type EditLayer,
  type EditPart,
  type EditPatch,
  type PatchEdit,
  type RollParts,
  type Target,
} from '../../../domain';
import styles from '../home.module.css';
import { LayerPanel } from './build-layer';
import { MixPanel } from './build-mix';
import { readTarget } from './target';
import type { Props } from './view';

const emitterOptions = EMITTER_NODES.map((node) => ({ value: node.id, name: EMITTERS[node.id] ?? node.name }));

const ROLL_PARTS: readonly { readonly key: keyof RollParts; readonly name: string }[] = [
  { key: 'sources', name: 'What the layers draw' },
  { key: 'warps', name: 'The warps' },
  { key: 'colours', name: 'The colours' },
  { key: 'motion', name: 'What moves' },
];

/** The lights get the look a short time after the last change, so a slide sends few looks. */
const SEND_MS = 150;

type LayerRowProps = {
  readonly patch: EditPatch;
  readonly layer: EditLayer;
  readonly index: number;
  readonly selected: boolean;
  readonly onSelect: () => void;
  readonly editor: PatchEdit;
};

function stateOf(layer: EditLayer): string {
  if (layer.muted) return 'Muted';
  return layer.solo ? 'Solo' : '';
}

function LayerRow({ patch, layer, index, selected, onSelect, editor }: LayerRowProps) {
  const alone = usePreview(animationOfLayer(patch, layer.id), index + 1);
  const name = `${index + 1} ${EMITTERS[layer.emitter] ?? layer.emitter}`;
  const detail = stateOf(layer);
  return (
    <StripRow
      name={name}
      {...(detail ? { detail } : {})}
      source={alone}
      layout="inline"
      state={selected ? 'chosen' : 'other'}
      pressHint="Tap to change this layer, hold to see only this layer in the mix"
      onPress={onSelect}
      onHold={() => editor.toggleSolo(layer.id)}
      onHoldEnd={() => editor.toggleSolo(layer.id)}
      order={index + 1}
    />
  );
}

function RollKey({ editor, index }: { readonly editor: PatchEdit; readonly index: number }) {
  const patch = editor.rolls[index];
  const source = usePreview(patch ? animationOfPatch(patch) : null, index);
  const name = `Before roll ${editor.rolls.length - index}`;
  return <LookKey name={name} source={source} pressHint="Go back to this look" onPress={() => editor.rollBack(index)} />;
}

function RollSheet({ editor, open, onClose }: { readonly editor: PatchEdit; readonly open: boolean; readonly onClose: () => void }) {
  const [parts, setParts] = useState<RollParts>({ sources: true, warps: true, colours: true, motion: false });
  return (
    <Sheet label="Roll" open={open} onClose={onClose}>
      <Text kind="title">Roll the dice on</Text>
      <Stack gap={1}>
        {ROLL_PARTS.map((part) => (
          <Switch key={part.key} label={part.name} on={parts[part.key]} onChange={(on) => setParts({ ...parts, [part.key]: on })} />
        ))}
      </Stack>
      <div className={styles.actions}>
        <Button kind="main" disabled={!Object.values(parts).some(Boolean)} onPress={() => editor.roll(parts)}>
          Roll
        </Button>
      </div>
      {editor.rolls.length > 0 ? (
        <div className={styles.keys}>
          {rollKeys(editor.rolls.length).map(({ key, index }) => (
            <RollKey key={key} editor={editor} index={index} />
          ))}
        </div>
      ) : null}
    </Sheet>
  );
}

type SaveSheetProps = {
  readonly editor: PatchEdit;
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onSave: (name: string, notes: string) => void;
};

function SaveSheet({ editor, open, onClose, onSave }: SaveSheetProps) {
  const [name, setName] = useState(editor.patch.name);
  const [notes, setNotes] = useState('');
  const bytes = patchBytes(editor.patch);
  const over = bytes > LIMITS.saveBytes;
  return (
    <Sheet label="Save the look" open={open} onClose={onClose}>
      <Text kind="title">Save the look</Text>
      <TextField label="Name" value={name} onChange={setName} />
      <TextField label="Notes" value={notes} onChange={setNotes} multiline />
      <Stack gap={2}>
        <SizeMeter label="How much of a light's memory the look uses" share={bytes / LIMITS.saveBytes} />
        <Text kind="caption" tone={over ? 'bad' : 'muted'}>
          {over
            ? `${(bytes / 1000).toFixed(1)} KB. A light keeps 3.8 KB, so after a power cut the app sends the look again.`
            : `${(bytes / 1000).toFixed(1)} of 3.8 KB`}
        </Text>
      </Stack>
      <div className={styles.actions}>
        <Button kind="main" disabled={!name.trim()} onPress={() => onSave(name.trim(), notes.trim())}>
          Save
        </Button>
      </div>
    </Sheet>
  );
}

function PartKey({ part, name, order, onPress }: { readonly part: EditPart; readonly name: string; readonly order: number; readonly onPress: () => void }) {
  const source = usePreview(animationOfPart(part), order);
  return <LookKey name={name} source={source} pressHint="Add this kept part" onPress={onPress} />;
}

type AddLayerProps = Pick<Props, 'house'> & { readonly editor: PatchEdit; readonly onAdded: () => void };

/** A new layer: one that draws a thing, the copied layer, or a part the household kept. */
function AddLayer({ house, editor, onAdded }: AddLayerProps) {
  const parts = house.library.fragments.flatMap((fragment) => {
    const part = partOfFragment(fragment.document);
    return part ? [{ id: fragment.id, name: fragment.document.name, part }] : [];
  });
  return (
    <Stack gap={4}>
      <Choice
        label="What the new layer draws"
        options={emitterOptions}
        value={null}
        onChange={(emitter) => {
          editor.addLayer(emitter);
          onAdded();
        }}
      />
      {editor.clipboard ? (
        <div className={styles.actions}>
          <Button
            onPress={() => {
              editor.pasteLayer();
              onAdded();
            }}
          >
            Paste the copied layer
          </Button>
        </div>
      ) : null}
      {parts.length > 0 ? (
        <div className={styles.keys}>
          {parts.map(({ id, name, part }, index) => (
            <PartKey
              key={id}
              part={part}
              name={name}
              order={index}
              onPress={() => {
                editor.pullPart(part);
                onAdded();
              }}
            />
          ))}
        </div>
      ) : null}
    </Stack>
  );
}

/** The newest roll is first. A roll keeps its key when a newer one comes in before it. */
const rollKeys = (count: number) => Array.from({ length: count }, (_roll, index) => ({ key: count - index, index }));

/** Sends the look to the lights a short time after each change. The look the session starts with is there already. */
function useLiveSend(patch: EditPatch, send: (patch: EditPatch) => void) {
  const sent = useRef(patch);
  const latest = useRef(send);
  useEffect(() => {
    latest.current = send;
  });
  useEffect(() => {
    if (sent.current === patch) return undefined;
    const timer = setTimeout(() => {
      sent.current = patch;
      latest.current(patch);
    }, SEND_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [patch]);
}

type PanelProps = Pick<Props, 'house' | 'actions'> & {
  readonly editor: PatchEdit;
  readonly target: Target;
  readonly layer: EditLayer | undefined;
  readonly selected: string;
  readonly open: string | null;
  readonly onOpen: (target: string | null) => void;
  readonly onSelect: (selected: string) => void;
};

/** What shows under the strips: the open layer, the way to add one, or the mix. */
function BuildPanel({ house, actions, editor, target, layer, selected, open, onOpen, onSelect }: PanelProps) {
  const { patch } = editor;
  const keepPart = (kept: EditLayer) => {
    const part = partOfLayer(patch, kept.id);
    const name = `${EMITTERS[kept.emitter] ?? 'Layer'} ${house.library.fragments.length + 1}`;
    if (part) actions.saveFragment(fragmentOfPart(part, name));
  };
  if (layer) {
    return (
      <div className={styles.panel} key={layer.id}>
        <LayerPanel
          editor={editor}
          palettes={house.palettes}
          onKeepPalette={(colours) => actions.keepPalette(`${patch.name} colours`, colours)}
          onKeepPart={() => keepPart(layer)}
          layer={layer}
          index={patch.layers.indexOf(layer)}
          open={open}
          onOpen={onOpen}
          onSelect={onSelect}
        />
      </div>
    );
  }
  return (
    <div className={styles.panel} key={selected}>
      {selected === 'add' ? (
        <AddLayer house={house} editor={editor} onAdded={() => onSelect('last')} />
      ) : (
        <MixPanel editor={editor} onReshuffle={() => actions.sendAnimation(target, animationOfPatch(patch), false)} />
      )}
    </div>
  );
}

type SessionProps = Props & { readonly start: EditPatch; readonly target: Target; readonly lookId: string | null };

function BuildSession({ house, actions, view, go, start, target, lookId }: SessionProps) {
  const editor = usePatchEdit(
    start,
    house.palettes.map((palette) => palette.colours),
  );
  /** `mix`, `add`, `last` for the newest layer, or the id of a layer. */
  const [selected, setSelected] = useState('mix');
  const [open, setOpen] = useState<string | null>(null);
  const { patch } = editor;
  useLiveSend(patch, (next) => actions.sendAnimation(target, animationOfPatch(next), true));
  const mix = usePreview(animationOfPatch(patch));
  const layer = selected === 'last' ? patch.layers.at(-1) : patch.layers.find((item) => item.id === selected);
  const select = (next: string) => {
    setSelected(next);
    setOpen(null);
  };
  return (
    <>
      <main className={styles.screen}>
        <header className={styles.top}>
          <div className={styles.title}>
            <Text kind="headline">{patch.name}</Text>
            {editor.canUndo ? <Button onPress={editor.undo}>Undo</Button> : null}
          </div>
          <Stack gap={1}>
            <StripRow
              name="Mix"
              source={mix}
              layout="inline"
              state={layer ? 'other' : 'chosen'}
              pressHint="The whole look. Tap to change what belongs to every layer"
              onPress={() => select('mix')}
            />
            {patch.layers.map((item, index) => (
              <LayerRow key={item.id} patch={patch} layer={item} index={index} selected={item.id === layer?.id} onSelect={() => select(item.id)} editor={editor} />
            ))}
          </Stack>
        </header>
        <BuildPanel house={house} actions={actions} editor={editor} target={target} layer={layer} selected={selected} open={open} onOpen={setOpen} onSelect={select} />
      </main>
      <nav className={styles.buildBar} aria-label="Build">
        <Button onPress={() => go({ building: false })}>Done</Button>
        {patch.layers.length < LIMITS.layers ? <Button onPress={() => select('add')}>+ Layer</Button> : null}
        <Button onPress={() => go({ sheet: 'roll' })}>Roll</Button>
        <Button kind="main" onPress={() => go({ sheet: 'save-patch' })}>
          Save
        </Button>
      </nav>
      <RollSheet editor={editor} open={view.sheet === 'roll'} onClose={() => go({ sheet: null })} />
      <SaveSheet
        editor={editor}
        open={view.sheet === 'save-patch'}
        onClose={() => go({ sheet: null })}
        onSave={(name, notes) => {
          const named = { ...patch, name };
          const isSame = lookId !== null && name === start.name;
          void actions.saveLook(name, animationOfPatch(named), { ...(isSame ? { id: lookId } : {}), ...(notes ? { notes } : {}) });
          actions.sendAnimation(target, animationOfPatch(named), true);
          go({ sheet: null, building: false });
        }}
      />
    </>
  );
}

/** The look of the target, taken apart: a stack of live strips, one per layer, with the mix on top. */
export function Build(props: Props) {
  const { house, view, go } = props;
  const reading = readTarget(house, view);
  const document = reading.play ? documentOf(reading.play.animation) : null;
  const canPlay = reading.lights.some((light) => light.answering && light.playsPatches);
  if (!reading.play || !document || !canPlay) {
    return (
      <main className={styles.screen}>
        <header className={styles.top}>
          <div className={styles.title}>
            <Text kind="headline">No layers to change</Text>
          </div>
        </header>
        <Stack gap={4}>
          <Text tone="muted">The look that plays is built into the lights.</Text>
          <div className={styles.actions}>
            <Button onPress={() => go({ building: false })}>Back</Button>
          </div>
        </Stack>
      </main>
    );
  }
  const { look } = reading.play;
  return <BuildSession key={look.id} {...props} start={patchOfDocument(document)} target={reading.target} lookId={look.isMine ? look.id : null} />;
}
