import type { Meta, StoryObj } from '@storybook/react-vite';
import Columns from './Columns';

const meta = {
    title: 'Layout/Columns',
    component: Columns,
    parameters: { layout: 'padded' },
    tags: ['autodocs'],
} satisfies Meta<typeof Columns>;

export default meta;
type Story = StoryObj<typeof meta>;

const card = (label: string, height = 120) => (
    <div
        style={{
            background: 'white',
            border: '1.5px solid rgba(206, 130, 219, 0.3)',
            borderRadius: 12,
            padding: 16,
            height,
        }}
    >
        <strong>{label}</strong>
    </div>
);

export const Equal: Story = {
    args: { ratios: [1, 1], gap: 16 },
    render: (args) => (
        <Columns {...args}>
            {card('Column A')}
            {card('Column B')}
        </Columns>
    ),
};

export const OneToTwo: Story = {
    args: { ratios: [1, 2], gap: 16, minWidth: '180px' },
    render: (args) => (
        <Columns {...args}>
            {card('Narrow (1)')}
            {card('Wide (2)')}
        </Columns>
    ),
};

export const ThreeColumns: Story = {
    args: { ratios: [1, 2, 1], gap: 12, minWidth: '160px' },
    render: (args) => (
        <Columns {...args}>
            {card('Side')}
            {card('Center (2x)')}
            {card('Side')}
        </Columns>
    ),
};

export const AutoWraps: Story = {
    args: { ratios: [1, 2], gap: 12, minWidth: '220px' },
    decorators: [
        (Story) => (
            <div style={{ maxWidth: 360, border: '1px dashed #ccc', padding: 12 }}>
                <Story />
            </div>
        ),
    ],
    render: (args) => (
        <Columns {...args}>
            {card('Narrow')}
            {card('Wide — collapses when there\'s not enough room')}
        </Columns>
    ),
};
