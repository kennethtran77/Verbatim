import type { Meta, StoryObj } from '@storybook/react-vite';
import VideogameAssetIcon from '@mui/icons-material/VideogameAsset';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import AssignmentIcon from '@mui/icons-material/Assignment';

import SectionHeader from './SectionHeader';

const meta = {
    title: 'Components/SectionHeader',
    component: SectionHeader,
    parameters: { layout: 'centered' },
    tags: ['autodocs'],
} satisfies Meta<typeof SectionHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const GameSettings: Story = {
    args: { icon: <VideogameAssetIcon />, title: 'Game Settings' },
};

export const Tenses: Story = {
    args: { icon: <MenuBookIcon />, title: 'Tenses' },
};

export const GameSummary: Story = {
    args: { icon: <AssignmentIcon />, title: 'Game Summary' },
};
