import CheckIcon from '@mui/icons-material/Check';
import { GameModeMeta } from '../../../models/gamemodes';
import styles from './GameModeCard.module.css';

type GameModeCardProps = {
    meta: GameModeMeta;
    selected: boolean;
    onClick: () => void;
};

const GameModeCard = ({ meta, selected, onClick }: GameModeCardProps) => {
    return (
        <button
            type="button"
            role="radio"
            aria-checked={selected}
            className={`${styles.card} ${selected ? styles.selected : ''}`}
            onClick={onClick}
        >
            <span className={styles.icon}>{meta.icon}</span>
            <span className={styles.body}>
                <span className={styles.name}>{meta.name}</span>
                <span className={styles.description}>{meta.description}</span>
            </span>
            {selected && (
                <span className={styles.checkMark} aria-hidden="true">
                    <CheckIcon fontSize="small" />
                </span>
            )}
        </button>
    );
};

export default GameModeCard;
