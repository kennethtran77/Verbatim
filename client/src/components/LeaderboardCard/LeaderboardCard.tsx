import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { LeaderboardValue } from "@verbatim/shared/conjugation_race";

import styles from './LeaderboardCard.module.css';
import { getCompactLeaderboardRows } from '../../utils/leaderboardRows';

export type LeaderboardCardProps = {
    leaderboard: LeaderboardValue[];
    playerName: string;
};

const LeaderboardCard = ({ leaderboard, playerName }: LeaderboardCardProps) => {
    const rows = getCompactLeaderboardRows(leaderboard, playerName);

    return (
        <div className={styles.card}>
            <header className={styles.header}>
                <EmojiEventsIcon />
                <span>Leaderboard</span>
            </header>
            <ol className={styles.list}>
                {rows.map((row) => {
                    if ('kind' in row) {
                        return <li key={row.key} className={styles.ellipsis}>...</li>;
                    }
                    return (
                        <li key={row.player.playerName} className={`${styles.row} ${row.isSelf ? styles.self : ''}`}>
                            <span className={styles.rank}>{row.rank}.</span>
                            <span className={styles.name}>{row.player.playerName}</span>
                            <span className={styles.score}>{row.player.score}</span>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
};

export default LeaderboardCard;
