import type { Meta, StoryObj } from '@storybook/react-vite';
import Cluster from './Cluster';

const meta = {
    title: 'Layout/Cluster',
    component: Cluster,
    parameters: { layout: 'padded' },
    tags: ['autodocs'],
    argTypes: {
        align: { control: 'inline-radio', options: ['start', 'center', 'end', 'baseline'] },
        justify: { control: 'inline-radio', options: ['start', 'center', 'end', 'space-between'] },
    },
} satisfies Meta<typeof Cluster>;

export default meta;
type Story = StoryObj<typeof meta>;

const chip = (label: string) => (
    <span
        style={{
            padding: '6px 14px',
            borderRadius: 999,
            background: 'rgba(206, 130, 219, 0.18)',
            color: '#CE82DB',
            fontSize: 13,
        }}
    >
        {label}
    </span>
);

export const Default: Story = {
    args: { gap: 8 },
    render: (args) => (
        <Cluster {...args}>
            {chip('Présent')}
            {chip('Passé Composé')}
            {chip('Imparfait')}
            {chip('Passé Simple')}
            {chip('Plus-que-parfait')}
        </Cluster>
    ),
};

export const CenterJustified: Story = {
    args: { gap: 16, justify: 'center' },
    render: Default.render,
};

export const SpaceBetween: Story = {
    args: { gap: 8, justify: 'space-between' },
    render: Default.render,
};
