import type { Meta, StoryObj } from '@storybook/react-vite';
import { SaveLookSheet, ScenesSheet } from './sheets';
import { Housed } from './story-support';
import type { Props } from './view';

function BothSheets(props: Props) {
  return (
    <>
      <ScenesSheet {...props} />
      <SaveLookSheet {...props} />
    </>
  );
}

/** The two small sheets of the page. The view says which one is open. */
const meta = {
  title: 'Pages/Home/Sheets',
  component: Housed,
  args: { part: BothSheets },
} satisfies Meta<typeof Housed>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Scenes: Story = { args: { start: { target: 'Lounge', sheet: 'scenes' } } };

export const SaveTheLook: Story = { args: { start: { target: 'Lounge', sheet: 'save-look' } } };
