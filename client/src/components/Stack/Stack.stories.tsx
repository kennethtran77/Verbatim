import type { Meta, StoryObj } from '@storybook/react-vite';
import Stack from './Stack';

const meta = {
    title: 'Layout/Stack',
    component: Stack,
    parameters: { layout: 'padded' },
    tags: ['autodocs'],
} satisfies Meta<typeof Stack>;

export default meta;
type Story = StoryObj<typeof meta>;

const box = (label: string, color = '#CE82DB') => (
    <div style={{ padding: 12, background: color, color: 'white', borderRadius: 8 }}>{label}</div>
);

export const Default: Story = {
    args: { gap: 12 },
    render: (args) => (
        <Stack {...args}>
            {box('First')}
            {box('Second')}
            {box('Third')}
        </Stack>
    ),
};

export const LargeGap: Story = {
    args: { gap: 40 },
    render: Default.render,
};

export const AlignCenter: Story = {
    args: { gap: 12, align: 'center' },
    render: (args) => (
        <Stack {...args}>
            <div style={{ width: 100, padding: 12, background: '#CE82DB', color: 'white', borderRadius: 8 }}>Narrow</div>
            <div style={{ width: 200, padding: 12, background: '#CE82DB', color: 'white', borderRadius: 8 }}>Wider</div>
            <div style={{ width: 150, padding: 12, background: '#CE82DB', color: 'white', borderRadius: 8 }}>Medium</div>
        </Stack>
    ),
};
