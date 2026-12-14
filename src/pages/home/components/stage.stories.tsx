import type { Meta, StoryObj } from '@storybook/react-vite';
import { Stage, StageTitle } from './stage';
import { Housed } from './story-support';
import type { Props } from './view';

function TitleAndStage(props: Props) {
  return (
    <>
      <StageTitle {...props} />
      <Stage {...props} />
    </>
  );
}

/** What the controls change: its name, its power and level, and its lights as live strips. */
const meta = {
  title: 'Pages/Home/Stage',
  component: Housed,
  args: { part: TitleAndStage },
} satisfies Meta<typeof Housed>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The house: one strip for each room. */
export const House: Story = {};

/** A room: one strip for each light. */
export const Room: Story = { args: { start: { target: 'Lounge' } } };

/** One light of the room is the target. The other lights step back. */
export const OneLight: Story = { args: { start: { target: 'Lounge', lightId: 'AA0000000003' } } };
