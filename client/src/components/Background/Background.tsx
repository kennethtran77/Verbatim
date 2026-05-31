import { ReactNode } from 'react';
import styles from './Background.module.css';

export type BackgroundProps = {
    children: ReactNode;
}

const Background = ({ children }: BackgroundProps) => {
    return (
        <div id={styles.background}>
            <div className={styles.decorations} aria-hidden="true" />
            <div className={styles.content}>
                {children}
            </div>
        </div>
    );
};

export default Background;
