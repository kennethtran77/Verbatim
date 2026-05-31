import { CSSProperties, HTMLAttributes } from 'react';
import styles from './Stack.module.css';
import { cssLength } from '../../utils/cssLength';

type StackProps = HTMLAttributes<HTMLDivElement> & {
    gap?: number | string;
    align?: 'start' | 'center' | 'end' | 'stretch';
};

const Stack = ({ gap, align, className = '', style, children, ...rest }: StackProps) => {
    const cssVars = {
        '--stack-gap': cssLength(gap),
        '--stack-align': align,
    } as CSSProperties;
    return (
        <div {...rest} className={`${styles.stack} ${className}`} style={{ ...cssVars, ...style }}>
            {children}
        </div>
    );
};

export default Stack;
