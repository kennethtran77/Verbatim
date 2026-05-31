import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import NumberStepper from './NumberStepper';

const meta = {
    title: 'Components/NumberStepper',
    component: NumberStepper,
    parameters: { layout: 'centered' },
    tags: ['autodocs'],
    args: {
        value: 5,
        min: 0,
        max: 10,
        step: 1,
        onChange: () => {},
    },
} satisfies Meta<typeof NumberStepper>;

export default meta;
type Story = StoryObj<typeof meta>;

const Wrapper = (args: React.ComponentProps<typeof NumberStepper>) => {
    const [value, setValue] = useState(args.value);
    return <NumberStepper {...args} value={value} onChange={setValue} />;
};

export const Default: Story = {
    args: { value: 5, min: 0, max: 10 },
    render: (args) => <Wrapper {...args} />,
};

export const AtMin: Story = {
    args: { value: 0, min: 0, max: 10 },
    render: (args) => <Wrapper {...args} />,
};

export const AtMax: Story = {
    args: { value: 30, min: 2, max: 30 },
    render: (args) => <Wrapper {...args} />,
};

export const MaxPlayers: Story = {
    args: { value: 12, min: 2, max: 30 },
    render: (args) => <Wrapper {...args} />,
};
