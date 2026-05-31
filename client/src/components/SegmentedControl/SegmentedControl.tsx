import styles from './SegmentedControl.module.css';

export type SegmentedControlOption<T> = {
    label: string;
    value: T;
};

type SegmentedControlProps<T> = {
    options: SegmentedControlOption<T>[];
    value: T;
    onChange: (value: T) => void;
    isEqual?: (a: T, b: T) => boolean;
    'aria-label'?: string;
};

const SegmentedControl = <T,>({
    options,
    value,
    onChange,
    isEqual = (a, b) => a === b,
    'aria-label': ariaLabel,
}: SegmentedControlProps<T>) => {
    return (
        <div className={styles.group} role="radiogroup" aria-label={ariaLabel}>
            {options.map((opt) => {
                const selected = isEqual(opt.value, value);
                return (
                    <button
                        key={opt.label}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={`${styles.segment} ${selected ? styles.selected : ''}`}
                        onClick={() => onChange(opt.value)}
                    >
                        {opt.label}
                    </button>
                );
            })}
        </div>
    );
};

export default SegmentedControl;
