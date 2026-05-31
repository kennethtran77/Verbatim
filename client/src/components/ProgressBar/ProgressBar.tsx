import styles from './ProgressBar.module.css';

type ProgressBarProps = {
    value: number;
    max: number;
};

const ProgressBar = ({ value, max }: ProgressBarProps) => {
    const pct = max <= 0 ? 0 : Math.max(0, Math.min(1, value / max));
    return (
        <div
            className={styles.track}
            role="progressbar"
            aria-valuenow={value}
            aria-valuemin={0}
            aria-valuemax={max}
        >
            <div className={styles.fill} style={{ width: `${pct * 100}%` }} />
        </div>
    );
};

export default ProgressBar;
