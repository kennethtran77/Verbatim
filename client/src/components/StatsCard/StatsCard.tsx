import VisibilityIcon from '@mui/icons-material/Visibility';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import PercentIcon from '@mui/icons-material/Percent';
import BarChartIcon from '@mui/icons-material/BarChart';

import styles from './StatsCard.module.css';

export type StatsCardProps = {
    seen: number;
    correct: number;
    incorrect: number;
    highlightCorrect?: boolean;
    highlightIncorrect?: boolean;
};

const StatsCard = ({ seen, correct, incorrect, highlightCorrect = false, highlightIncorrect = false }: StatsCardProps) => {
    const answered = correct + incorrect;
    const accuracy = answered === 0 ? '—' : `${Math.round((correct / answered) * 100)}%`;

    return (
        <div className={styles.card}>
            <header className={styles.header}>
                <BarChartIcon />
                <span>Stats</span>
            </header>
            <ul className={styles.list}>
                <li className={styles.row}>
                    <VisibilityIcon className={styles.icon} fontSize="small" />
                    <span className={styles.value}>{seen}</span>
                    <span className={styles.label}>Seen</span>
                </li>
                <li className={`${styles.row} ${highlightCorrect ? styles.flashCorrect : ''}`}>
                    <CheckCircleIcon className={styles.icon} fontSize="small" />
                    <span className={styles.value}>{correct}</span>
                    <span className={styles.label}>Correct</span>
                </li>
                <li className={`${styles.row} ${highlightIncorrect ? styles.flashIncorrect : ''}`}>
                    <CancelIcon className={styles.icon} fontSize="small" />
                    <span className={styles.value}>{incorrect}</span>
                    <span className={styles.label}>Wrong</span>
                </li>
                <li className={styles.row}>
                    <PercentIcon className={styles.icon} fontSize="small" />
                    <span className={styles.value}>{accuracy}</span>
                    <span className={styles.label}>Accuracy</span>
                </li>
            </ul>
        </div>
    );
};

export default StatsCard;
