import styles from './StickyTimer.module.css';

type StickyTimerProps = {
  secondsLeft: number;
};

/** Seconds left at which the note starts to wobble. */
const URGENT_SECONDS = 10;

const formatClock = (total: number) => {
  const minutes = Math.floor(total / 60);
  const seconds = total - minutes * 60;
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
};

/** The race clock, on a sticky note. It wobbles once each second near the end. */
const StickyTimer = ({ secondsLeft }: StickyTimerProps) => {
  const urgent = secondsLeft <= URGENT_SECONDS && secondsLeft > 0;
  const clock = formatClock(Math.max(0, secondsLeft));

  return (
    <div className={styles.note} role="timer" aria-label={`${clock} left`}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2 2" />
        <path d="M9 2h6" />
      </svg>
      {/* Keyed by the second, so each tick restarts the wobble. */}
      <span key={urgent ? secondsLeft : 'calm'} className={urgent ? styles.urgent : styles.time}>{clock}</span>
    </div>
  );
};

export default StickyTimer;
