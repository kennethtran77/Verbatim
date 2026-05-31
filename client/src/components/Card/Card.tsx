import { ReactNode } from 'react';
import styles from './Card.module.css';

type CardElement = 'div' | 'section' | 'aside' | 'article';

type CardProps = {
    as?: CardElement;
    children: ReactNode;
    className?: string;
    padding?: string | number;
};

const Card = ({ as: Tag = 'div', children, className, padding }: CardProps) => {
    const resolvedPadding = typeof padding === 'number' ? `${padding}px` : padding;
    const style = resolvedPadding ? { padding: resolvedPadding } : undefined;
    const composedClassName = className ? `${styles.card} ${className}` : styles.card;

    return (
        <Tag className={composedClassName} style={style}>
            {children}
        </Tag>
    );
};

export default Card;
