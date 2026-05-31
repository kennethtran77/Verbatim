import type { Meta, StoryObj } from '@storybook/react-vite';

import MoodBadge from './MoodBadge';

const meta = {
    title: 'Components/MoodBadge',
    component: MoodBadge,
    parameters: { layout: 'centered' },
    tags: ['autodocs'],
    argTypes: {
        variant: {
            control: 'select',
            options: ['indicatif', 'conditionnel', 'subjonctif', 'imperatif'],
        },
    },
} satisfies Meta<typeof MoodBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Indicatif: Story = { args: { variant: 'indicatif' } };
export const Conditionnel: Story = { args: { variant: 'conditionnel' } };
export const Subjonctif: Story = { args: { variant: 'subjonctif' } };
export const Imperatif: Story = { args: { variant: 'imperatif' } };

export const AllVariants: Story = {
    args: { variant: 'indicatif' },
    render: () => (
        <div style={{ display: 'flex', gap: 16 }}>
            <MoodBadge variant="indicatif" />
            <MoodBadge variant="conditionnel" />
            <MoodBadge variant="subjonctif" />
            <MoodBadge variant="imperatif" />
        </div>
    ),
};
