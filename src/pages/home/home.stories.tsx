import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { demoHouse, shippedLook, type FakeWorldOptions } from '../../domain/in-page';
import { withFakeHouse } from './components/story-support';
import { Home } from './home';

const demo = demoHouse();
const TWO_HOURS = 2 * 60 * 60 * 1000;

/** The Lounge as it is when another phone holds it. */
const lockedHouse = (): FakeWorldOptions => ({
  ...demo,
  lights: demo.lights.map((light) => (light.roomId === 'Lounge' ? { ...light, lockedBy: 'app-0000beef', lockUntil: Date.now() + TWO_HOURS } : light)),
});

/** The Study plays a look that hears the room. */
const soundHouse = (): FakeWorldOptions => ({
  ...demo,
  lights: demo.lights.map((light) => (light.roomId === 'Study' ? { ...light, isOn: true, animation: shippedLook('audio-line').animation } : light)),
});

/**
 * The whole app: one screen. On top is the target, the thing every control changes, and its lights as
 * live strips. Under it are three panels: Looks (what plays), Tune (how it plays), Day (when it plays).
 * Tap acts and hold tries. A tap on a strip narrows the target; Build takes the look apart into layer strips.
 * Every story runs the real API on a house of fake lights.
 */
const meta = {
  title: 'Pages/Home',
  component: Home,
  decorators: [withFakeHouse],
} satisfies Meta<typeof Home>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The app as it opens: every room, its strip, and which lights are on. */
export const House: Story = {};

/** The app opens where it closed. Change the room or the panel, then load the story again. */
export const OpensWhereItClosed: Story = { args: { remember: true } };

/** The key at the top right has a mark, and Setup starts with the new version. */
export const AppUpdate: Story = { args: { start: { sheet: 'setup' }, appUpdate: { version: '2.4.0', onInstall: fn() } } };

export const Room: Story = { args: { start: { target: 'Lounge' } } };

/** One light of the room is the target: the controls change only that light. */
export const OneLight: Story = { args: { start: { target: 'Lounge', lightId: 'AA0000000003' } } };

export const AllLooks: Story = { args: { start: { target: 'Lounge', library: true } } };

export const Tune: Story = { args: { start: { target: 'Lounge', panel: 'tune' } } };

/** Lights without the layer engine play the looks they have built in, with the controls those looks give. */
export const TuneBuiltIn: Story = { args: { start: { target: 'Kitchen', panel: 'tune' } } };

export const Palettes: Story = { args: { start: { target: 'Lounge', panel: 'tune', colours: 'palettes' } } };

export const SingleColours: Story = { args: { start: { target: 'Lounge', panel: 'tune', colours: 'single' } } };

export const Day: Story = { args: { start: { target: 'Kitchen', panel: 'day' } } };

export const DayOfTheHouse: Story = { args: { start: { panel: 'day' } } };

export const AddATime: Story = { args: { start: { target: 'Kitchen', panel: 'day', composing: true } } };

/** Another phone holds the Lounge until a time, so this app cannot change it. */
export const Locked: Story = { args: { start: { target: 'Lounge' } }, parameters: { house: lockedHouse } };

/** The look as a stack of live strips: the mix on top, then one strip for each layer. */
export const Build: Story = { args: { start: { target: 'Lounge', building: true } } };

export const Scenes: Story = { args: { start: { target: 'Lounge', sheet: 'scenes' } } };

export const Setup: Story = { args: { start: { sheet: 'setup' } } };

export const AddALight: Story = { args: { start: { sheet: 'add-light' } } };

export const NoLights: Story = { parameters: { house: (): FakeWorldOptions => ({ lights: [] }) } };

/** A look that hears the room shows what it hears. */
export const HearsTheRoom: Story = { args: { start: { target: 'Study', panel: 'tune' } }, parameters: { house: soundHouse } };
