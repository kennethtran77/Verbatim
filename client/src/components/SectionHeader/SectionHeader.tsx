import { ReactElement } from 'react';
import styles from './SectionHeader.module.css';

type SectionHeaderProps = {
    icon: ReactElement;
    title: string;
};

const SectionHeader = ({ icon, title }: SectionHeaderProps) => {
    return (
        <div className={styles.header}>
            <span className={styles.iconCircle}>{icon}</span>
            <span className={styles.title}>{title}</span>
        </div>
    );
};

export default SectionHeader;
