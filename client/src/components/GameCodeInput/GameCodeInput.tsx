import { ChangeEvent, ClipboardEvent, KeyboardEvent, useRef } from 'react';
import styles from './GameCodeInput.module.css';

type GameCodeInputProps = {
    length?: number;
    value: string;
    onChange: (value: string) => void;
    onComplete?: (value: string) => void;
    autoFocus?: boolean;
};

const normalize = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');

const GameCodeInput = ({ length = 4, value, onChange, onComplete, autoFocus = false }: GameCodeInputProps) => {
    const refs = useRef<(HTMLInputElement | null)[]>([]);

    const emit = (next: string) => {
        const clipped = next.slice(0, length);
        onChange(clipped);
        if (clipped.length === length && onComplete) onComplete(clipped);
    };

    const focusBox = (i: number) => {
        const target = Math.max(0, Math.min(length - 1, i));
        const el = refs.current[target];
        if (el) {
            el.focus();
            el.select();
        }
    };

    const handleChange = (i: number) => (e: ChangeEvent<HTMLInputElement>) => {
        const ch = normalize(e.target.value).slice(-1);
        if (!ch) return;
        const next = i < value.length
            ? value.slice(0, i) + ch + value.slice(i + 1)
            : (value + ch).slice(0, length);
        emit(next);
        focusBox(i + 1);
    };

    const handleKeyDown = (i: number) => (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace') {
            if (value[i]) {
                emit(value.slice(0, i));
                focusBox(i);
            } else if (i > 0) {
                emit(value.slice(0, i - 1));
                focusBox(i - 1);
            }
            e.preventDefault();
        } else if (e.key === 'ArrowLeft' && i > 0) {
            e.preventDefault();
            focusBox(i - 1);
        } else if (e.key === 'ArrowRight' && i < length - 1) {
            e.preventDefault();
            focusBox(i + 1);
        }
    };

    const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault();
        const pasted = normalize(e.clipboardData.getData('text')).slice(0, length);
        if (!pasted) return;
        emit(pasted);
        focusBox(Math.min(pasted.length, length - 1));
    };

    return (
        <div className={styles.group}>
            {Array.from({ length }).map((_, i) => (
                <input
                    key={i}
                    ref={(el) => { refs.current[i] = el; }}
                    className={styles.box}
                    type="text"
                    inputMode="text"
                    autoCapitalize="characters"
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={1}
                    value={value[i] ?? ''}
                    onChange={handleChange(i)}
                    onKeyDown={handleKeyDown(i)}
                    onPaste={handlePaste}
                    autoFocus={autoFocus && i === 0}
                    aria-label={`Game code letter ${i + 1}`}
                />
            ))}
        </div>
    );
};

export default GameCodeInput;
