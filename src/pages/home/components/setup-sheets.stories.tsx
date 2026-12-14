import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import type { FakeWorldOptions } from '../../../domain/in-page';
import { AddLightSheet, SetupSheet } from './setup-sheets';
import { Housed } from './story-support';
import type { Props } from './view';

const failed = { version: 'web-1', problem: 'GitHub replied 503', onCheck: () => undefined };

function WithFailedUpdate(props: Props) {
  return <SetupSheet {...props} app={failed} />;
}

function BothSheets(props: Props) {
  return (
    <>
      <SetupSheet {...props} />
      <AddLightSheet {...props} />
    </>
  );
}

/** Setup of the house: each light, its room, its updates, and the way to add a light. */
const meta = {
  title: 'Pages/Home/Setup sheets',
  component: Housed,
  args: { part: BothSheets },
} satisfies Meta<typeof Housed>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Setup: Story = { args: { start: { sheet: 'setup' } } };

export const AddALight: Story = { args: { start: { sheet: 'add-light' } } };

/** A house without a light shows only the way to add one. */
export const NoLights: Story = { args: { start: { sheet: 'setup' }, house: (): FakeWorldOptions => ({ lights: [] }) } };

/** The lights of the Lounge take turns: a chase in the order of the lights, then half as far apart. */
export const Timing: Story = {
  args: { start: { sheet: 'setup' } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /Lounge/ }));
    const timing = await canvas.findByRole('radiogroup', { name: 'How the lights run against each other' });
    const inStep = within(timing).getByRole('radio', { name: 'In step' });
    await waitFor(() => expect(inStep).toHaveAttribute('aria-checked', 'true'));
    await userEvent.click(within(timing).getByRole('radio', { name: 'Chase' }));
    await waitFor(() => expect(within(timing).getByRole('radio', { name: 'Chase' })).toHaveAttribute('aria-checked', 'true'));
    const spread = await canvas.findByRole('radiogroup', { name: 'Spread' });
    await userEvent.click(within(spread).getByRole('radio', { name: 'Half' }));
    await waitFor(() => expect(within(spread).getByRole('radio', { name: 'Half' })).toHaveAttribute('aria-checked', 'true'));
  },
};

/** The phone app could not read which build is the newest. */
export const UpdateFailed: Story = { args: { part: WithFailedUpdate, start: { sheet: 'setup' } } };
