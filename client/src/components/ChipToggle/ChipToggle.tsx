import CheckIcon from '@mui/icons-material/Check';
import styles from './ChipToggle.module.css';

type ChipToggleProps = {
    label: string;
    checked: boolean;
    onChange: () => void;
    disabled?: boolean;
    'aria-label'?: string;
};

const ChipToggle = ({ label, checked, onChange, disabled = false, 'aria-label': ariaLabel }: ChipToggleProps) => {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={ariaLabel ?? label}
            disabled={disabled}
            className={`${styles.chip} ${checked ? styles.checked : ''}`}
            onClick={onChange}
        >
            <span>{label}</span>
            {checked && <CheckIcon className={styles.check} fontSize="small" />}
        </button>
    );
};

export default ChipToggle;
