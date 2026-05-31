import { ReactNode, useEffect, useRef } from 'react';
import CloseIcon from '@mui/icons-material/Close';

import styles from './Modal.module.css';

type ModalProps = {
    active: boolean;
    onClose: () => void;
    title?: string;
    children?: ReactNode;
};

const Modal = ({ active, onClose, title, children }: ModalProps) => {
    const closeRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!active) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKeyDown);
        closeRef.current?.focus();
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [active, onClose]);

    if (!active) return null;

    return (
        <div
            className={styles.backdrop}
            onClick={onClose}
            role="presentation"
        >
            <div
                className={styles.modal}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label={title}
            >
                <button
                    type="button"
                    ref={closeRef}
                    className={styles.closeButton}
                    onClick={onClose}
                    aria-label="Close"
                >
                    <CloseIcon fontSize="small" />
                </button>
                {title && <h2 className={styles.title}>{title}</h2>}
                <div className={styles.body}>{children}</div>
            </div>
        </div>
    );
};

export default Modal;
