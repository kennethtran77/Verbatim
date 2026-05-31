import type { Meta, StoryObj } from '@storybook/react-vite';
import DownloadIcon from '@mui/icons-material/Download';
import VideogameAssetIcon from '@mui/icons-material/VideogameAsset';
import SettingsIcon from '@mui/icons-material/Settings';
import AddIcon from '@mui/icons-material/Add';

import TopBarBadge from './TopBarBadge';

const meta = {
    title: 'Components/TopBarBadge',
    component: TopBarBadge,
    parameters: { layout: 'centered' },
    tags: ['autodocs'],
} satisfies Meta<typeof TopBarBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const GameLobby: Story = {
    args: {
        icon: <DownloadIcon fontSize="small" />,
        label: 'Game Lobby',
    },
};

export const CreateGame: Story = {
    args: {
        icon: <AddIcon fontSize="small" />,
        label: 'Create Game',
    },
};

export const ConjugationRaceWithGear: Story = {
    args: {
        icon: <VideogameAssetIcon fontSize="small" />,
        label: 'Conjugation Race',
        trailing: <SettingsIcon fontSize="small" />,
    },
};
