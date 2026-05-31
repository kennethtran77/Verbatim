import type { Preview, Decorator } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router-dom';

import '../src/App.css';

const withRouter: Decorator = (Story) => (
    <MemoryRouter initialEntries={['/']}>
        <Story />
    </MemoryRouter>
);

const preview: Preview = {
    decorators: [withRouter],
    parameters: {
        controls: {
            matchers: {
                color: /(background|color)$/i,
                date: /Date$/i,
            },
        },
        backgrounds: {
            default: 'verbatim',
            values: [
                { name: 'verbatim', value: '#F4F4F4' },
                { name: 'white', value: '#FFFFFF' },
                { name: 'dark', value: '#1a1a1a' },
            ],
        },
        a11y: {
            test: 'todo',
        },
    },
};

export default preview;
