import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { SearchField } from './search-field';

const meta = {
  title: 'Design system/Search field',
  component: SearchField,
  args: { label: 'Search looks', value: '', onChange: fn() },
  render: function Render(args) {
    const [, update] = useArgs<typeof args>();
    return (
      <SearchField
        {...args}
        onChange={(value) => {
          update({ value });
          args.onChange(value);
        }}
      />
    );
  },
} satisfies Meta<typeof SearchField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const WithText: Story = { args: { value: 'ink' } };
