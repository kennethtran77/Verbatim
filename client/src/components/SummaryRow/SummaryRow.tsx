import { ReactElement, ReactNode } from 'react';
import styles from './SummaryRow.module.css';

type SummaryRowProps = {
    icon: ReactElement;
    value: ReactNode;
    label?: string;
    trailing?: ReactNode;
};

const SummaryRow = ({ icon, value, label, trailing }: SummaryRowProps) => {
    return (
        <div className={styles.row}>
            <span className={styles.icon}>{icon}</span>
            <div className={styles.text}>
                <div className={styles.value}>{value}</div>
                {label && <div className={styles.label}>{label}</div>}
            </div>
            {trailing && <span className={styles.trailing}>{trailing}</span>}
        </div>
    );
};

export default SummaryRow;
