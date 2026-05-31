import { CSSProperties, HTMLAttributes } from 'react';
import styles from './Cluster.module.css';
import { cssLength } from '../../utils/cssLength';

type ClusterProps = HTMLAttributes<HTMLDivElement> & {
    gap?: number | string;
    align?: 'start' | 'center' | 'end' | 'baseline';
    justify?: 'start' | 'center' | 'end' | 'space-between';
    wrap?: boolean;
};

const Cluster = ({
    gap,
    align = 'center',
    justify = 'start',
    wrap = true,
    className = '',
    style,
    children,
    ...rest
}: ClusterProps) => {
    const cssVars = {
        '--cluster-gap': cssLength(gap),
        '--cluster-align': align,
        '--cluster-justify': justify === 'start' || justify === 'end' ? `flex-${justify}` : justify,
        '--cluster-wrap': wrap ? 'wrap' : 'nowrap',
    } as CSSProperties;
    return (
        <div {...rest} className={`${styles.cluster} ${className}`} style={{ ...cssVars, ...style }}>
            {children}
        </div>
    );
};

export default Cluster;
