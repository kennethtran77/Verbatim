import { Children, CSSProperties, HTMLAttributes } from 'react';
import styles from './Sidebar.module.css';
import { cssLength } from '../../utils/cssLength';

type SidebarProps = HTMLAttributes<HTMLDivElement> & {
    /** Visual placement of the side panel. The first child is always rendered as main, the second as side. */
    sidePosition?: 'left' | 'right';
    /** Width the side panel prefers when there's room. */
    sideWidth?: string;
    /** Minimum width the main column may shrink to before wrapping. */
    contentMin?: string;
    gap?: number | string;
};

const Sidebar = ({
    sidePosition = 'right',
    sideWidth,
    contentMin,
    gap,
    className = '',
    style,
    children,
    ...rest
}: SidebarProps) => {
    const [main, side] = Children.toArray(children);
    const cssVars = {
        '--sidebar-gap': cssLength(gap),
        '--sidebar-side-width': sideWidth,
        '--sidebar-content-min': contentMin,
    } as CSSProperties;

    return (
        <div
            {...rest}
            className={`${styles.sidebar} ${styles[sidePosition]} ${className}`}
            style={{ ...cssVars, ...style }}
        >
            <div className={styles.main}>{main}</div>
            <div className={styles.side}>{side}</div>
        </div>
    );
};

export default Sidebar;
