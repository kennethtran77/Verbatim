import { ReactElement, ReactNode } from 'react';
import styles from './PageHeading.module.css';

type PageHeadingProps = {
    title: ReactNode;
    subtitle?: ReactNode;
    icon?: ReactElement;
    size?: 'small' | 'large';
};

const PageHeading = ({ title, subtitle, icon, size = 'small' }: PageHeadingProps) => {
    const alignClass = icon ? styles.center : styles.left;
    const sizeClass = size === 'large' ? styles.large : styles.small;

    return (
        <div className={`${styles.heading} ${alignClass} ${sizeClass}`}>
            {icon && <div className={styles.icon}>{icon}</div>}
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
        </div>
    );
};

export default PageHeading;
