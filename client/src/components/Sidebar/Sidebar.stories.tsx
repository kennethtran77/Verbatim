import type { Meta, StoryObj } from '@storybook/react-vite';
import Sidebar from './Sidebar';

const meta = {
    title: 'Layout/Sidebar',
    component: Sidebar,
    parameters: { layout: 'padded' },
    tags: ['autodocs'],
    argTypes: {
        sidePosition: { control: 'inline-radio', options: ['left', 'right'] },
    },
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

const card = (title: string, color = 'white', height = 200) => (
    <div
        style={{
            background: color,
            borderRadius: 12,
            padding: 20,
            height,
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
            border: '1px solid #eee',
        }}
    >
        <strong>{title}</strong>
    </div>
);

export const Default: Story = {
    args: { sidePosition: 'right', sideWidth: '280px', contentMin: '50%', gap: 24 },
    render: (args) => (
        <Sidebar {...args}>
            {card('Main column', '#FAF7FB', 240)}
            {card('Side panel', 'white', 240)}
        </Sidebar>
    ),
};

export const SideOnLeft: Story = {
    args: { sidePosition: 'left', sideWidth: '200px', contentMin: '60%', gap: 24 },
    render: Default.render,
};

export const NarrowViewport: Story = {
    args: { sidePosition: 'right', sideWidth: '280px', contentMin: '70%', gap: 16 },
    decorators: [
        (Story) => (
            <div style={{ maxWidth: 400, border: '1px dashed #ccc', padding: 12 }}>
                <Story />
            </div>
        ),
    ],
    render: Default.render,
};
