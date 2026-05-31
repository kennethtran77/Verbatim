import type { Meta, StoryObj } from '@storybook/react-vite';

import ProgressBar from './ProgressBar';

const meta = {
    title: 'Components/ProgressBar',
    component: ProgressBar,
    parameters: { layout: 'padded' },
    tags: ['autodocs'],
    decorators: [
        (Story) => (
            <div style={{ width: 400 }}>
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof ProgressBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { args: { value: 0, max: 100 } };
export const Quarter: Story = { args: { value: 25, max: 100 } };
export const Half: Story = { args: { value: 50, max: 100 } };
export const ThreeQuarters: Story = { args: { value: 75, max: 100 } };
export const Full: Story = { args: { value: 100, max: 100 } };
