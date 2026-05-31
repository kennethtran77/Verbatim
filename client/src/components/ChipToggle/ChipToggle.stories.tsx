import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import ChipToggle from './ChipToggle';

const meta = {
    title: 'Components/ChipToggle',
    component: ChipToggle,
    parameters: { layout: 'centered' },
    tags: ['autodocs'],
    args: {
        label: 'Présent',
        checked: false,
        disabled: false,
        onChange: () => {},
    },
} satisfies Meta<typeof ChipToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unchecked: Story = { args: { checked: false } };

export const Checked: Story = { args: { checked: true } };

export const Disabled: Story = { args: { checked: false, disabled: true } };

export const Interactive: Story = {
    render: (args) => {
        const [checked, setChecked] = useState(args.checked);
        return <ChipToggle {...args} checked={checked} onChange={() => setChecked((v) => !v)} />;
    },
};
