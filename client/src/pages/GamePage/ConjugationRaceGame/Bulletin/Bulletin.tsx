import { LeaderboardValue } from '@verbatim/shared/conjugation_race';
import useFlipList from '../../../../hooks/useFlipList.hook';
import { getCompactLeaderboardRows } from '../../../../utils/leaderboardRows';

import styles from './Bulletin.module.css';

type BulletinProps = {
  leaderboard: LeaderboardValue[];
  playerName: string;
};

/** The teacher's note under the standings: where you are relative to the player just ahead. */
export const teacherComment = (leaderboard: LeaderboardValue[], playerName: string): string => {
  const index = leaderboard.findIndex(p => p.playerName === playerName);
  if (index < 0 || leaderboard.length < 2) return '';
  const self = leaderboard[index];
  if (index === 0) {
    return leaderboard[1].score === self.score ? 'Tied for first — allez !' : 'In the lead — bravo !';
  }
  const ahead = leaderboard[index - 1];
  const gap = ahead.score - self.score;
  if (gap === 0) return `Level with ${ahead.playerName} — allez !`;
  return `${gap} ${gap === 1 ? 'point' : 'points'} behind ${ahead.playerName} — accroche-toi !`;
};

/** Live standings as a school report card. Rows slide when ranks change. */
const Bulletin = ({ leaderboard, playerName }: BulletinProps) => {
  const register = useFlipList<HTMLLIElement>();
  const rows = getCompactLeaderboardRows(leaderboard, playerName);
  const comment = teacherComment(leaderboard, playerName);

  return (
    <section className={styles.slip} aria-labelledby="bulletin-heading">
      <span className={styles.tape} aria-hidden="true" />
      <h2 id="bulletin-heading">Bulletin</h2>
      <ol className={styles.rows}>
        {rows.map((row) => {
          if ('kind' in row) {
            return <li key={row.key} className={styles.gap} aria-hidden="true">…</li>;
          }
          const key = row.player.playerName;
          return (
            <li key={key} ref={register(key)} className={`${styles.row} ${row.isSelf ? styles.self : ''}`}>
              <span className={styles.rank}>{row.rank}</span>
              <span className={styles.name}>{row.player.playerName}{row.isSelf && <span className={styles.srOnly}> (you)</span>}</span>
              <span className={styles.score}>{row.player.score}</span>
            </li>
          );
        })}
      </ol>
      {comment && <p className={styles.comment}>{comment}</p>}
    </section>
  );
};

export default Bulletin;
