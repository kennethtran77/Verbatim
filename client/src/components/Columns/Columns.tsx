import { Children, CSSProperties, HTMLAttributes } from 'react';
import styles from './Columns.module.css';
import { cssLength } from '../../utils/cssLength';

type ColumnsProps = HTMLAttributes<HTMLDivElement> & {
    /** Relative widths of each column. Length should match the number of children. */
    ratios: number[];
    gap?: number | string;
    /** Minimum width each column may shrink to before the row wraps. Defaults to "200px". */
    minWidth?: string;
};

const Columns = ({ ratios, gap, minWidth, className = '', style, children, ...rest }: ColumnsProps) => {
    const items = Children.toArray(children);
    const cssVars = {
        '--columns-gap': cssLength(gap),
        '--columns-min': minWidth,
    } as CSSProperties;

    return (
        <div {...rest} className={`${styles.columns} ${className}`} style={{ ...cssVars, ...style }}>
            {items.map((child, i) => (
                <div key={i} className={styles.col} style={{ flexGrow: ratios[i] ?? 1 }}>
                    {child}
                </div>
            ))}
        </div>
    );
};

export default Columns;
