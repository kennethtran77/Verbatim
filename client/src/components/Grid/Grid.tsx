import { CSSProperties, HTMLAttributes } from 'react';
import styles from './Grid.module.css';
import { cssLength } from '../../utils/cssLength';

type GridProps = HTMLAttributes<HTMLDivElement> & {
    /** Minimum column width before wrapping (e.g. "260px"). */
    min?: string;
    gap?: number | string;
};

const Grid = ({ min, gap, className = '', style, children, ...rest }: GridProps) => {
    const cssVars = {
        '--grid-min': min,
        '--grid-gap': cssLength(gap),
    } as CSSProperties;
    return (
        <div {...rest} className={`${styles.grid} ${className}`} style={{ ...cssVars, ...style }}>
            {children}
        </div>
    );
};

export default Grid;
