import { ReactElement } from 'react';
import RecordVoiceOverIcon from '@mui/icons-material/RecordVoiceOver';
import AltRouteIcon from '@mui/icons-material/AltRoute';
import PsychologyIcon from '@mui/icons-material/Psychology';
import CampaignIcon from '@mui/icons-material/Campaign';

import styles from './MoodBadge.module.css';

export type MoodVariant = 'indicatif' | 'conditionnel' | 'subjonctif' | 'imperatif';

type MoodBadgeProps = {
    variant: MoodVariant;
};

const ICONS: Record<MoodVariant, ReactElement> = {
    indicatif: <RecordVoiceOverIcon />,
    conditionnel: <AltRouteIcon />,
    subjonctif: <PsychologyIcon />,
    imperatif: <CampaignIcon />,
};

const NAMES: Record<MoodVariant, string> = {
    indicatif: 'Indicatif',
    conditionnel: 'Conditionnel',
    subjonctif: 'Subjonctif',
    imperatif: 'Impératif',
};

const MoodBadge = ({ variant }: MoodBadgeProps) => {
    return (
        <span
            className={`${styles.badge} ${styles[variant]}`}
            role="img"
            aria-label={NAMES[variant]}
        >
            {ICONS[variant]}
        </span>
    );
};

export default MoodBadge;
