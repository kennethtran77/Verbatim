import { CSSProperties } from 'react';
import styles from './Ruler.module.css';

type RulerProps = {
  elapsed: number;
  total: number;
};

const formatClock = (total: number) => {
  const minutes = Math.floor(total / 60);
  const seconds = total - minutes * 60;
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
};

/** Time used in the round, measured on a ruler with a pencil marking the spot. */
const Ruler = ({ elapsed, total }: RulerProps) => {
  const fraction = total <= 0 ? 0 : Math.max(0, Math.min(1, elapsed / total));
  const style = { '--progress': `${fraction * 100}%` } as CSSProperties;

  return (
    <div className={styles.wrap}>
      <div className={styles.labels} aria-hidden="true">
        <span>0:00</span>
        <span>Time used</span>
        <span>{formatClock(total)}</span>
      </div>
      <div
        className={styles.ruler}
        style={style}
        role="progressbar"
        aria-label="Time used"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={elapsed}
      >
        <div className={styles.fill} />
        <svg className={styles.pencil} width="18" height="22" viewBox="0 0 18 22" aria-hidden="true">
          <path d="M9 21 1 6V1h16v5z" />
        </svg>
      </div>
    </div>
  );
};

export default Ruler;
