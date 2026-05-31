import { useState } from 'react';

import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

import { LeaderboardValue } from '@verbatim/shared/conjugation_race';
import Card from '../Card/Card';

import styles from './LeaderboardTable.module.css';
import { getLeaderboardPlayerRows } from '../../utils/leaderboardRows';

type LeaderboardTableProps = {
    leaderboard: LeaderboardValue[];
    playerName: string;
    topN?: number;
};

const LeaderboardTable = ({ leaderboard, playerName, topN = 5 }: LeaderboardTableProps) => {
    const [expanded, setExpanded] = useState(false);
    const displayed = expanded
        ? getLeaderboardPlayerRows(leaderboard, playerName)
        : getLeaderboardPlayerRows(leaderboard, playerName).slice(0, topN);

    return (
        <Card padding="24px">
            <header className={styles.header}>
                <EmojiEventsIcon className={styles.headerIcon} />
                <span className="uppercase">Leaderboard</span>
            </header>

            <div className={styles.colHeaders}>
                <span className="uppercase">Rank</span>
                <span className="uppercase">Player</span>
                <span className={`uppercase ${styles.colScore}`}>Score</span>
            </div>

            <ol className={styles.list}>
                {displayed.map((row) => {
                    const { player, rank, isSelf } = row;
                    const rankClass = rank === 1 ? styles.rank1 : rank === 2 ? styles.rank2 : rank === 3 ? styles.rank3 : '';
                    return (
                        <li
                            key={player.playerName}
                            className={`${styles.row} ${isSelf ? styles.self : ''}`}
                        >
                            <span className={`${styles.rankBadge} ${rankClass}`}>{rank}</span>
                            <span className={styles.avatar}>
                                {player.playerName.charAt(0).toUpperCase()}
                            </span>
                            <span className={styles.name}>
                                {player.playerName}{isSelf && ' (You)'}
                            </span>
                            <span className={styles.score}>{player.score}</span>
                        </li>
                    );
                })}
            </ol>

            {leaderboard.length > topN && !expanded && (
                <button type="button" className={styles.viewFull} onClick={() => setExpanded(true)}>
                    <span>View Full Leaderboard</span>
                    <ChevronRightIcon fontSize="small" />
                </button>
            )}
        </Card>
    );
};

export default LeaderboardTable;
