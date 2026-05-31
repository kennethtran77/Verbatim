import { ReactNode } from 'react';
import styles from './Page.module.css';

type PageProps = {
    children: ReactNode;
    maxWidth?: number | string;
    padding?: string;
};

const Page = ({ children, maxWidth = 1280, padding = '20px 48px 32px' }: PageProps) => {
    const resolvedMaxWidth = typeof maxWidth === 'number' ? `${maxWidth}px` : maxWidth;

    return (
        <div className={styles.page} style={{ maxWidth: resolvedMaxWidth, padding }}>
            {children}
        </div>
    );
};

export default Page;
