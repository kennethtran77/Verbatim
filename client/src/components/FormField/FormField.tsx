import { ReactNode } from 'react';
import styles from './FormField.module.css';

type FormFieldProps = {
    label: ReactNode;
    children: ReactNode;
    hint?: ReactNode;
    caption?: ReactNode;
    variant?: 'default' | 'caps';
    align?: 'left' | 'center';
    htmlFor?: string;
};

const FormField = ({
    label,
    children,
    hint,
    caption,
    variant = 'default',
    align = 'left',
    htmlFor,
}: FormFieldProps) => {
    const variantClass = variant === 'caps' ? styles.caps : styles.default;
    const alignClass = align === 'center' ? styles.center : styles.left;

    return (
        <div className={`${styles.field} ${alignClass}`}>
            <label className={`${styles.label} ${variantClass}`} htmlFor={htmlFor}>
                {label}
            </label>
            {children}
            {caption && <div className={styles.caption}>{caption}</div>}
            {hint && <p className={styles.hint}>{hint}</p>}
        </div>
    );
};

export default FormField;
