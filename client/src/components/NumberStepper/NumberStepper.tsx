import { ChangeEvent } from 'react';
import RemoveIcon from '@mui/icons-material/Remove';
import AddIcon from '@mui/icons-material/Add';

import styles from './NumberStepper.module.css';

type NumberStepperProps = {
    value: number;
    onChange: (value: number) => void;
    min?: number;
    max?: number;
    step?: number;
    'aria-label'?: string;
};

const NumberStepper = ({
    value,
    onChange,
    min = -Infinity,
    max = Infinity,
    step = 1,
    'aria-label': ariaLabel,
}: NumberStepperProps) => {
    const clamp = (n: number) => Math.max(min, Math.min(max, n));

    const handleDecrement = () => onChange(clamp(value - step));
    const handleIncrement = () => onChange(clamp(value + step));
    const handleInput = (e: ChangeEvent<HTMLInputElement>) => {
        const n = Number(e.target.value);
        if (Number.isFinite(n)) onChange(clamp(n));
    };

    return (
        <div className={styles.stepper}>
            <button
                type="button"
                className={styles.button}
                onClick={handleDecrement}
                disabled={value <= min}
                aria-label="Decrease"
            >
                <RemoveIcon fontSize="small" />
            </button>
            <input
                className={styles.input}
                type="number"
                value={value}
                onChange={handleInput}
                min={min}
                max={max}
                step={step}
                aria-label={ariaLabel}
            />
            <button
                type="button"
                className={styles.button}
                onClick={handleIncrement}
                disabled={value >= max}
                aria-label="Increase"
            >
                <AddIcon fontSize="small" />
            </button>
        </div>
    );
};

export default NumberStepper;
