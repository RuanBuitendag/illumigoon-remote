/*
 * Where a person is in the app. The app is one screen: a target on top, what it shows in the
 * middle, and one of three panels under it. Build takes the same screen over for a while.
 */
import type { HouseActions, HouseView, Target } from '../../../domain';

export type Panel = 'looks' | 'tune' | 'day';

type SheetName = 'setup' | 'add-light' | 'scenes' | 'save-look' | 'roll' | 'save-patch';

export type View = {
  /** `house`, or the id of a room. */
  readonly target: string;
  /** One light of the room, or null for the whole room. */
  readonly lightId: string | null;
  readonly panel: Panel;
  /** Looks shows every look, not only the few on the keys. */
  readonly library: boolean;
  /** How far into the colours Tune is: the bar, the palettes, or the single colours. */
  readonly colours: 'bar' | 'palettes' | 'single';
  /** The colour control Tune changes. Null is the first one of the look. */
  readonly colourControl: string | null;
  /** Day shows the form for a new time. */
  readonly composing: boolean;
  readonly building: boolean;
  readonly sheet: SheetName | null;
};

export type Go = (change: Partial<View>) => void;

export const HOUSE = 'house';

export const START: View = {
  target: HOUSE,
  lightId: null,
  panel: 'looks',
  library: false,
  colours: 'bar',
  colourControl: null,
  composing: false,
  building: false,
  sheet: null,
};

/** What every part of the page gets: the live house, the actions, and where the person is. */
export type Props = { readonly house: HouseView; readonly actions: HouseActions; readonly view: View; readonly go: Go };

export const targetOfView = (view: View): Target => ({ roomId: view.target === HOUSE ? null : view.target, lightId: view.lightId });
