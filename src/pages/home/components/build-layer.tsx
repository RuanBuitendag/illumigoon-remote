import { useState } from 'react';
import { PaletteBar } from '../../../composites';
import { Button, Choice, Stack, Switch } from '../../../design-system';
import {
  BLENDS,
  EMITTERS,
  EMITTER_NODES,
  LIMITS,
  WARPS,
  WARP_NODES,
  findNode,
  targetOf,
  type CatalogParameter,
  type EditLayer,
  type EditWarp,
  type Palette,
  type PatchEdit,
} from '../../../domain';
import styles from '../home.module.css';
import { Colours } from './colours';
import { Setting } from './setting';

const emitterOptions = EMITTER_NODES.map((node) => ({ value: node.id, name: EMITTERS[node.id] ?? node.name }));
const warpOptions = WARP_NODES.map((node) => ({ value: node.id, name: WARPS[node.id] ?? node.name }));
const blendOptions = Object.entries(BLENDS).map(([value, name]) => ({ value, name }));

type Props = {
  readonly editor: PatchEdit;
  readonly palettes: readonly Palette[];
  readonly onKeepPalette: (colours: readonly string[]) => void;
  /** Keeps the layer, with what moves it, as a part for other looks. */
  readonly onKeepPart: () => void;
  readonly layer: EditLayer;
  readonly index: number;
  readonly open: string | null;
  readonly onOpen: (target: string | null) => void;
  /** The layer is gone, or another one must take its place on the screen. */
  readonly onSelect: (selected: string) => void;
};

type NodeProps = Pick<Props, 'editor' | 'layer' | 'open' | 'onOpen'>;

type NumberProps = NodeProps & {
  /** The part of the layer the number belongs to: `emitter`, `layer`, `colour` or the id of a warp. */
  readonly part: string;
  readonly parameter: CatalogParameter;
  readonly value: number;
  readonly onChange: (value: number) => void;
};

function NumberSetting({ editor, layer, open, onOpen, part, parameter, value, onChange }: NumberProps) {
  const target = parameter.fixed ? null : targetOf(layer, part, parameter.key);
  return <Setting editor={editor} target={target} parameter={parameter} value={value} onChange={onChange} open={open} onOpen={onOpen} />;
}

function SourceNode(props: NodeProps) {
  const { editor, layer } = props;
  return (
    <Stack gap={3}>
      <Choice label="What the layer draws" layout="row" options={emitterOptions} value={layer.emitter} onChange={(emitter) => editor.setEmitter(layer.id, emitter)} />
      {findNode(EMITTER_NODES, layer.emitter).params.map((parameter) => (
        <NumberSetting
          key={parameter.key}
          {...props}
          part="emitter"
          parameter={parameter}
          value={layer.settings[parameter.key] ?? parameter.initial}
          onChange={(value) => editor.setSetting(layer.id, parameter.key, value)}
        />
      ))}
    </Stack>
  );
}

type WarpProps = NodeProps & { readonly warp: EditWarp; readonly onRemoved: () => void };

function WarpNode(props: WarpProps) {
  const { editor, layer, warp, onRemoved } = props;
  const at = layer.warps.indexOf(warp);
  return (
    <Stack gap={3}>
      {findNode(WARP_NODES, warp.kind).params.map((parameter) => (
        <NumberSetting
          key={parameter.key}
          {...props}
          part={warp.id}
          parameter={parameter}
          value={warp.settings[parameter.key] ?? parameter.initial}
          onChange={(value) => editor.setWarpSetting(layer.id, warp.id, parameter.key, value)}
        />
      ))}
      <Switch label="Off for now" on={warp.bypass} onChange={() => editor.toggleWarp(layer.id, warp.id)} />
      <div className={styles.actions}>
        <Button disabled={at === 0} onPress={() => editor.moveWarp(layer.id, warp.id, -1)}>
          Earlier
        </Button>
        <Button disabled={at === layer.warps.length - 1} onPress={() => editor.moveWarp(layer.id, warp.id, 1)}>
          Later
        </Button>
        <Button
          onPress={() => {
            editor.removeWarp(layer.id, warp.id);
            onRemoved();
          }}
        >
          Remove
        </Button>
      </div>
    </Stack>
  );
}

const OPACITY: CatalogParameter = { key: 'opacity', label: 'Opacity', min: 0, max: 1, initial: 1 };
const PALETTE_START: CatalogParameter = { key: 'paletteOffset', label: 'Start', min: 0, max: 1, initial: 0 };
const PALETTE_SPAN: CatalogParameter = { key: 'paletteSpan', label: 'Span', min: 0, max: 4, initial: 1 };

function BlendNode(props: NodeProps) {
  const { editor, layer } = props;
  return (
    <Stack gap={3}>
      <Choice label="How it mixes with the layers under it" options={blendOptions} value={layer.blend} onChange={(blend) => editor.setLayer(layer.id, (item) => ({ ...item, blend }))} />
      <NumberSetting {...props} part="layer" parameter={OPACITY} value={layer.opacity} onChange={(opacity) => editor.setLayer(layer.id, (item) => ({ ...item, opacity }))} />
    </Stack>
  );
}

type ColourProps = NodeProps & Pick<Props, 'palettes' | 'onKeepPalette'>;

function ColourNode(props: ColourProps) {
  const { editor, layer, palettes, onKeepPalette } = props;
  const [step, setStep] = useState<'bar' | 'palettes' | 'single'>('bar');
  const setColours = (colours: readonly string[]) => {
    editor.setLayer(layer.id, (item) => ({ ...item, colours }));
  };
  if (step !== 'bar') {
    return <Colours colours={layer.colours} palettes={palettes} step={step} onStep={setStep} onChange={setColours} onKeep={onKeepPalette} />;
  }
  return (
    <Stack gap={3}>
      <PaletteBar label="The colours of the layer. Change them" colours={layer.colours} onPress={() => setStep('palettes')} />
      <NumberSetting
        {...props}
        part="colour"
        parameter={PALETTE_START}
        value={layer.paletteOffset}
        onChange={(paletteOffset) => editor.setLayer(layer.id, (item) => ({ ...item, paletteOffset }))}
      />
      <NumberSetting
        {...props}
        part="colour"
        parameter={PALETTE_SPAN}
        value={layer.paletteSpan}
        onChange={(paletteSpan) => editor.setLayer(layer.id, (item) => ({ ...item, paletteSpan }))}
      />
    </Stack>
  );
}

type WholeProps = Pick<Props, 'editor' | 'layer' | 'index' | 'onKeepPart' | 'onSelect'>;

/** What acts on the layer as a whole: mute, order, copies and its removal. */
function WholeNode({ editor, layer, index, onKeepPart, onSelect }: WholeProps) {
  const count = editor.patch.layers.length;
  return (
    <Stack gap={3}>
      <Switch label="Muted" on={layer.muted} onChange={() => editor.toggleMute(layer.id)} />
      <Switch label="Solo" on={layer.solo} onChange={() => editor.toggleSolo(layer.id)} />
      <div className={styles.actions}>
        <Button disabled={index === 0} onPress={() => editor.moveLayer(layer.id, -1)}>
          Earlier
        </Button>
        <Button disabled={index === count - 1} onPress={() => editor.moveLayer(layer.id, 1)}>
          Later
        </Button>
        <Button disabled={count >= LIMITS.layers} onPress={() => editor.duplicateLayer(layer.id)}>
          Duplicate
        </Button>
        <Button onPress={() => editor.copyLayer(layer.id)}>Copy</Button>
        <Button onPress={onKeepPart}>Keep as a part</Button>
        <Button
          disabled={count <= 1}
          onPress={() => {
            editor.removeLayer(layer.id);
            onSelect('mix');
          }}
        >
          Remove
        </Button>
      </div>
    </Stack>
  );
}

type BodyProps = Props & { readonly node: string; readonly onNode: (node: string) => void };

/** The open link of the chain. */
function NodeBody(props: BodyProps) {
  const { editor, layer, node, onNode } = props;
  const warp = layer.warps.find((item) => item.id === node);
  if (warp) return <WarpNode {...props} warp={warp} onRemoved={() => onNode('source')} />;
  if (node === 'source') return <SourceNode {...props} />;
  if (node === 'add-warp') return <Choice label="A warp to add" options={warpOptions} value={null} onChange={(kind) => editor.addWarp(layer.id, kind)} />;
  if (node === 'blend') return <BlendNode {...props} />;
  if (node === 'colour') return <ColourNode {...props} />;
  if (node === 'layer') return <WholeNode {...props} />;
  return null;
}

/**
 * One layer as the chain it is: what it draws, each warp in order, how it mixes in, its colour.
 * One link of the chain is open at a time.
 */
export function LayerPanel(props: Props) {
  const { layer } = props;
  const [node, setNode] = useState('source');
  const nodes = [
    { value: 'source', name: EMITTERS[layer.emitter] ?? layer.emitter },
    ...layer.warps.map((item) => ({ value: item.id, name: WARPS[item.kind] ?? item.kind })),
    ...(layer.warps.length < LIMITS.warps ? [{ value: 'add-warp', name: '+ Warp' }] : []),
    { value: 'blend', name: 'Blend' },
    { value: 'colour', name: 'Colour' },
    { value: 'layer', name: 'Layer' },
  ];
  return (
    <Stack gap={4}>
      <Choice label="Part of the layer" layout="row" options={nodes} value={node} onChange={setNode} />
      <NodeBody {...props} node={node} onNode={setNode} />
    </Stack>
  );
}
