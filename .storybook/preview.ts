import type { Decorator, Preview } from '@storybook/react-vite';
import { createElement } from 'react';
import { themes } from 'storybook/theming';
import '../src/design-system';

/** A page fills the screen. A primitive or a composite gets room around it. */
const withRoomAround: Decorator = (Story, { title }) => (title.startsWith('Pages/') ? createElement(Story) : createElement('div', { style: { padding: '1rem' } }, createElement(Story)));

const preview: Preview = {
  tags: ['autodocs'],
  decorators: [withRoomAround],
  parameters: {
    layout: 'fullscreen',
    backgrounds: { disable: true },
    a11y: { test: 'error' },
    docs: { theme: themes.dark },
    options: {
      storySort: { order: ['Directions', 'Design system', 'Composites', 'Pages'] },
    },
    viewport: {
      options: {
        phone: { name: 'iPhone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
        laptop: { name: 'Laptop', styles: { width: '1440px', height: '900px' }, type: 'desktop' },
      },
    },
  },
  initialGlobals: {
    viewport: { value: 'phone', isRotated: false },
  },
};

export default preview;
