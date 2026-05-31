import { ReactElement } from 'react';
import VideogameAssetIcon from '@mui/icons-material/VideogameAsset';

import { GameMode } from '@verbatim/shared/game';

export interface GameModeMeta {
    value: GameMode;
    name: string;
    description: string;
    icon: ReactElement;
}

export const gameModeMetas: GameModeMeta[] = [
    {
        value: 'conjugation-race',
        name: 'Conjugation Race',
        description: 'Conjugate as many verbs as you can in a limited time.',
        icon: <VideogameAssetIcon />,
    },
];

export const getGameModeMeta = (value: string): GameModeMeta | undefined =>
    gameModeMetas.find((m) => m.value === value);

export const getGameModeName = (value: string): string =>
    getGameModeMeta(value)?.name ?? value;
