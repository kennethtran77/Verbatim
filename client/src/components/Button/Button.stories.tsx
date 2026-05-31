import type { Meta, StoryObj } from '@storybook/react-vite';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';

import Button from './Button';

const meta = {
    title: 'Components/Button',
    component: Button,
    parameters: { layout: 'centered' },
    tags: ['autodocs'],
    argTypes: {
        type: { control: 'select', options: ['yellow', 'purple', 'white', 'clear'] },
        align: { control: 'inline-radio', options: ['left', 'center', 'right'] },
    },
    args: {
        text: 'Click me',
        type: 'yellow',
        align: 'center',
        disabled: false,
    },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Yellow: Story = {
    args: { text: 'Create Game', type: 'yellow', icon: <RocketLaunchIcon /> },
};

export const Purple: Story = {
    args: { text: 'Back', type: 'purple', icon: <ArrowBackIcon /> },
};

export const Clear: Story = {
    args: { text: 'Back', type: 'clear', icon: <ArrowBackIcon /> },
};

export const Disabled: Story = {
    args: { text: 'Submit', type: 'yellow', icon: <ArrowForwardIcon />, disabled: true },
};

export const AsLink: Story = {
    args: { text: 'Home', type: 'purple', link: '/', icon: <ArrowBackIcon /> },
};

export const TextOnly: Story = {
    args: { text: 'No icon here', type: 'yellow' },
};
