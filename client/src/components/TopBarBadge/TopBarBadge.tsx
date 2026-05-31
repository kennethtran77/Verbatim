import { ReactElement } from 'react';
import styles from './TopBarBadge.module.css';

type TopBarBadgeProps = {
    icon: ReactElement;
    label: string;
    trailing?: ReactElement;
};

const TopBarBadge = ({ icon, label, trailing }: TopBarBadgeProps) => {
    return (
        <div className={styles.badge}>
            <span className={styles.icon}>{icon}</span>
            <span>{label}</span>
            {trailing && <span className={styles.trailing}>{trailing}</span>}
        </div>
    );
};

export default TopBarBadge;
