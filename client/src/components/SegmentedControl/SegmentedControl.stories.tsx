import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import SegmentedControl from './SegmentedControl';

const durationOptions = [
    { label: '30s', value: '30' },
    { label: '1m', value: '60' },
    { label: '1m 30s', value: '90' },
    { label: '2m', value: '120' },
    { label: '5m', value: '300' },
];

const meta = {
    title: 'Components/SegmentedControl',
    component: SegmentedControl<string>,
    parameters: { layout: 'centered' },
    tags: ['autodocs'],
    args: {
        options: durationOptions,
        value: '90',
        onChange: () => {},
    },
} satisfies Meta<typeof SegmentedControl<string>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Durations: Story = {
    render: (args) => {
        const [value, setValue] = useState(args.value);
        return <SegmentedControl {...args} value={value} onChange={setValue} />;
    },
};

export const TwoOptions: Story = {
    args: {
        options: [
            { label: 'On', value: 'on' },
            { label: 'Off', value: 'off' },
        ],
        value: 'on',
    },
    render: (args) => {
        const [value, setValue] = useState(args.value);
        return <SegmentedControl {...args} value={value} onChange={setValue} />;
    },
};
