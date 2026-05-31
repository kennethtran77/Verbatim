import type { Meta, StoryObj } from '@storybook/react-vite';
import Grid from './Grid';

const meta = {
    title: 'Layout/Grid',
    component: Grid,
    parameters: { layout: 'padded' },
    tags: ['autodocs'],
} satisfies Meta<typeof Grid>;

export default meta;
type Story = StoryObj<typeof meta>;

const card = (label: string) => (
    <div
        style={{
            padding: 16,
            border: '1.5px solid rgba(206, 130, 219, 0.3)',
            borderRadius: 12,
            background: 'white',
        }}
    >
        <strong>{label}</strong>
        <div style={{ fontSize: 13, color: '#666', marginTop: 4 }}>Card description text.</div>
    </div>
);

export const Default: Story = {
    args: { min: '260px', gap: 12 },
    render: (args) => (
        <Grid {...args}>
            {card('Conjugation Race')}
            {card('Vocabulary Sprint')}
            {card('Listening Drill')}
            {card('Translation Race')}
        </Grid>
    ),
};

export const SmallerMin: Story = {
    args: { min: '160px', gap: 8 },
    render: (args) => (
        <Grid {...args}>
            {Array.from({ length: 10 }).map((_, i) => card(`Item ${i + 1}`))}
        </Grid>
    ),
};
