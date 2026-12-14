/*
 * The user stories of docs/user-stories, each as a test: a person does the steps in the page, the
 * real API changes a house of fake lights, and the page must show the result.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, screen, waitFor, within } from 'storybook/test';
import { demoHouse, type FakeWorldOptions } from '../../domain/in-page';
import { withFakeHouse } from './components/story-support';
import { Home } from './home';

const TWO_HOURS = 2 * 60 * 60 * 1000;

const lockedHouse = (): FakeWorldOptions => ({
  ...demoHouse(),
  lights: demoHouse().lights.map((light) => (light.roomId === 'Lounge' ? { ...light, lockedBy: 'app-0000beef', lockUntil: Date.now() + TWO_HOURS } : light)),
});

const meta = {
  title: 'Pages/Home/User stories',
  component: Home,
  decorators: [withFakeHouse],
} satisfies Meta<typeof Home>;

export default meta;
type Story = StoryObj<typeof meta>;

const button = (name: string | RegExp) => screen.findByRole('button', { name });
const pressed = (element: HTMLElement) => element.getAttribute('aria-pressed') === 'true';
const move = (slider: HTMLElement, value: number) => fireEvent.change(slider, { target: { value: String(value) } });
/** A hold starts after 400 ms, and a new light needs some messages to join. */
const SLOW = { timeout: 3000 };
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Story 1. I open the app and turn off a room that is on. */
export const TurnARoomOff: Story = {
  play: async ({ userEvent }) => {
    const power = await button('Lounge power');
    await expect(pressed(power)).toBe(true);
    await userEvent.click(power);
    await waitFor(() => expect(pressed(power)).toBe(false));
    await expect(await screen.findByText('2 of 4 on')).toBeVisible();
  },
};

/** Story 2. I turn the whole house off with one key, and on again. */
export const TurnTheHouseOffAndOn: Story = {
  play: async ({ userEvent }) => {
    const power = await button('Whole house power');
    // The key changes the lights that are there, so wait until every room is.
    await expect(await screen.findByText('3 of 4 on')).toBeVisible();
    await userEvent.click(power);
    await expect(await screen.findByText('All off')).toBeVisible();
    await userEvent.click(power);
    await expect(await screen.findByText('4 of 4 on')).toBeVisible();
  },
};

/** Story 3. I go to a room and play another look there. */
export const PlayALookInARoom: Story = {
  play: async ({ userEvent }) => {
    await userEvent.click(await screen.findByRole('radio', { name: 'Lounge' }));
    await expect(await screen.findByRole('heading', { name: 'Lava lamp' })).toBeVisible();
    const key = await button(/^Audio line/);
    await expect(pressed(key)).toBe(false);
    await userEvent.click(key);
    await expect(await screen.findByRole('heading', { name: 'Audio line' })).toBeVisible();
    await waitFor(() => expect(pressed(key)).toBe(true));
  },
};

/** Story 4. I dim a room, and the level stays where I put it. */
export const DimARoom: Story = {
  args: { start: { target: 'Lounge' } },
  play: async () => {
    const level = await screen.findByRole('slider', { name: 'Lounge level' });
    await move(level, 30);
    await waitFor(() => expect(level).toHaveAttribute('aria-valuetext', '30%'));
    // The lights answer in this time. An answer must not move the level back.
    await pause(700);
    await expect(level).toHaveAttribute('aria-valuetext', '30%');
  },
};

/** Story 5. I change one light of a room and leave the others. */
export const ChangeOneLight: Story = {
  args: { start: { target: 'Lounge' } },
  play: async ({ userEvent }) => {
    const sofa = await button(/^Sofa/);
    await userEvent.click(sofa);
    await waitFor(() => expect(pressed(sofa)).toBe(true));
    const level = await screen.findByRole('slider', { name: 'Sofa level' });
    await expect(level).toHaveAttribute('aria-valuetext', '50%');
    await move(level, 90);
    await waitFor(() => expect(level).toHaveAttribute('aria-valuetext', '90%'));
    await userEvent.click(sofa);
    await expect(await screen.findByRole('slider', { name: 'Lounge level' })).toHaveAttribute('aria-valuetext', '80%');
  },
};

/** Story 6. Another phone locked the room. I see it, and I cannot change the room. */
export const ALockedRoomSaysSo: Story = {
  args: { start: { target: 'Lounge' } },
  parameters: { house: lockedHouse },
  play: async () => {
    await expect(await button('Lounge power')).toBeDisabled();
    await expect(await screen.findByRole('slider', { name: 'Lounge level' })).toBeDisabled();
    const notes = await screen.findAllByText(/Locked/);
    await expect(notes.length).toBeGreaterThan(0);
  },
};

/** Story 7. I change a control of the look, and it moves in the steps the light gives. */
export const TuneALook: Story = {
  args: { start: { target: 'Kitchen', panel: 'tune' } },
  play: async () => {
    const speed = await screen.findByRole('slider', { name: 'Speed' });
    await expect(speed).toHaveAttribute('aria-valuetext', '0.60');
    await move(speed, 1.25);
    await waitFor(() => expect(speed).toHaveAttribute('aria-valuetext', '1.25'));
    await pause(700);
    await expect(speed).toHaveAttribute('aria-valuetext', '1.25');
  },
};

/** Story 8. I set the room to go off in 30 minutes. */
export const SetAnOffTimer: Story = {
  args: { start: { target: 'Kitchen', panel: 'day' } },
  play: async ({ userEvent }) => {
    const half = await screen.findByRole('radio', { name: '30 min' });
    await userEvent.click(half);
    await waitFor(() => expect(half).toBeChecked());
  },
};

/** Story 9. I add a time for the room, then I remove a time. */
export const AddAndRemoveATime: Story = {
  args: { start: { target: 'Kitchen', panel: 'day' } },
  play: async ({ userEvent }) => {
    await expect(await screen.findAllByRole('button', { name: 'Remove' })).toHaveLength(1);
    await userEvent.click(await button('Add a time'));
    await userEvent.click(await button('Save'));
    await waitFor(async () => expect(await screen.findAllByRole('button', { name: 'Remove' })).toHaveLength(2));
    await expect(await screen.findByText('18:00')).toBeVisible();
    const [first] = await screen.findAllByRole('button', { name: 'Remove' });
    if (!first) throw new Error('The room has no time to remove');
    await userEvent.click(first);
    await waitFor(async () => expect(await screen.findAllByRole('button', { name: 'Remove' })).toHaveLength(1));
  },
};

/** Story 10. I keep what the room plays as a scene with a name. */
export const KeepAScene: Story = {
  args: { start: { target: 'Lounge', sheet: 'scenes' } },
  play: async ({ userEvent }) => {
    const keep = await button('Keep');
    await expect(keep).toBeDisabled();
    await userEvent.type(await screen.findByRole('textbox', { name: 'Name of the scene' }), 'Film night');
    await userEvent.click(keep);
    const kept = await screen.findAllByText('Film night');
    await expect(kept.length).toBeGreaterThan(0);
  },
};

/** Story 11. I give a room a new name, and the app shows the new name. */
export const RenameARoom: Story = {
  args: { start: { sheet: 'setup' } },
  play: async ({ userEvent }) => {
    const setup = within(await screen.findByRole('dialog', { name: 'Setup' }));
    await userEvent.click(await setup.findByRole('button', { name: /^Study/ }));
    const name = await screen.findByRole('textbox', { name: 'Name of the room' });
    await userEvent.clear(name);
    await userEvent.type(name, 'Office');
    await userEvent.tab();
    await expect(await screen.findByRole('radio', { name: 'Office' })).toBeVisible();
    await expect(screen.queryByRole('radio', { name: 'Study' })).toBeNull();
  },
};

/** Story 12. A light has new software. I update it, and the notice goes away. */
export const UpdateALight: Story = {
  args: { start: { sheet: 'setup' } },
  play: async ({ userEvent }) => {
    await expect(await screen.findByText('Bed has an update')).toBeVisible();
    await userEvent.click(await button('Update'));
    await waitFor(() => expect(screen.queryByText('Bed has an update')).toBeNull());
  },
};

/** Story 13. I add a new light: I flash it to be sure, name it, and put it in a room. */
export const AddALight: Story = {
  args: { start: { sheet: 'add-light' } },
  play: async ({ userEvent }) => {
    await userEvent.click(await button(/^New light 0001/));
    await expect(await screen.findByText('It flashes white now')).toBeVisible();
    await userEvent.click(await button('This is the one'));
    const add = await button('Add to the house');
    await expect(add).toBeDisabled();
    await userEvent.type(await screen.findByRole('textbox', { name: 'Name' }), 'Lamp');
    const sheet = within(await screen.findByRole('dialog', { name: 'Add a light' }));
    await userEvent.click(await sheet.findByRole('radio', { name: 'Study' }));
    await userEvent.click(add);
    await userEvent.click(await screen.findByRole('radio', { name: 'Study' }));
    const lamp = await screen.findByRole('button', { name: /^Lamp/ }, SLOW);
    await waitFor(() => expect(lamp).toBeVisible(), SLOW);
  },
};

/** Story 14. I take a look apart, add a layer, and go back to the room. */
export const BuildALook: Story = {
  args: { start: { target: 'Lounge', building: true } },
  play: async ({ userEvent }) => {
    await expect(await screen.findAllByRole('button', { name: /Tap to change this layer/ })).toHaveLength(2);
    await userEvent.click(await button('+ Layer'));
    const kinds = within(await screen.findByRole('radiogroup', { name: 'What the new layer draws' }));
    await userEvent.click(await kinds.findByRole('radio', { name: 'Wave' }));
    await waitFor(async () => expect(await screen.findAllByRole('button', { name: /Tap to change this layer/ })).toHaveLength(3));
    await userEvent.click(await button('Done'));
    await expect(await screen.findByRole('slider', { name: 'Lounge level' })).toBeEnabled();
  },
};

/** Story 15. I hold a look to try it. When I let go, the room plays what it played before. */
export const HoldTriesALook: Story = {
  args: { start: { target: 'Lounge' } },
  play: async ({ userEvent }) => {
    // Hold only when the room shows what it plays, so the release has a look to go back to.
    await expect(await screen.findByRole('heading', { name: 'Lava lamp' })).toBeVisible();
    const key = await button(/^Audio line/);
    await userEvent.pointer({ keys: '[MouseLeft>]', target: key });
    await expect(await screen.findByRole('heading', { name: 'Audio line' }, SLOW)).toBeVisible();
    await userEvent.pointer({ keys: '[/MouseLeft]', target: key });
    await expect(await screen.findByRole('heading', { name: 'Lava lamp' }, SLOW)).toBeVisible();
    await expect(pressed(key)).toBe(false);
  },
};

/** Story 16. I open every look and search for one by name. */
export const FindALook: Story = {
  args: { start: { target: 'Lounge', library: true } },
  play: async ({ userEvent }) => {
    const all = await screen.findAllByRole('button', { name: /Tap to play/ });
    await userEvent.type(await screen.findByRole('searchbox'), 'candle');
    await waitFor(() => expect(screen.getAllByRole('button', { name: /Tap to play/ }).length).toBeLessThan(all.length));
    await expect(await button(/^Candle/)).toBeVisible();
  },
};
