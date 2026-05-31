import type { LeaderboardValue } from '@verbatim/shared/conjugation_race';

export type LeaderboardPlayerRow = {
    player: LeaderboardValue;
    rank: number;
    isSelf: boolean;
};

export type LeaderboardRow = LeaderboardPlayerRow | { kind: 'ellipsis'; key: string };

export const getLeaderboardPlayerRows = (
    leaderboard: LeaderboardValue[],
    playerName: string,
): LeaderboardPlayerRow[] =>
    leaderboard.map((player, index) => ({
        player,
        rank: index + 1,
        isSelf: player.playerName === playerName,
    }));

export const getCompactLeaderboardRows = (
    leaderboard: LeaderboardValue[],
    playerName: string,
): LeaderboardRow[] => {
    const playerRows = getLeaderboardPlayerRows(leaderboard, playerName);
    const playerIdx = leaderboard.findIndex((p) => p.playerName === playerName);
    const playerRank = playerIdx + 1;
    const lastIdx = leaderboard.length - 1;

    if (leaderboard.length <= 4) {
        return playerRows;
    }

    const rows: LeaderboardRow[] = [];
    rows.push(...playerRows.slice(0, 3));

    if (playerRank > 3 && playerIdx < lastIdx) {
        rows.push({ kind: 'ellipsis', key: 'ellipsis-self' });
        rows.push(playerRows[playerIdx]);
    }

    if (lastIdx > 3 && lastIdx !== playerIdx) {
        rows.push({ kind: 'ellipsis', key: 'ellipsis-last' });
        rows.push(playerRows[lastIdx]);
    }

    return rows;
};
