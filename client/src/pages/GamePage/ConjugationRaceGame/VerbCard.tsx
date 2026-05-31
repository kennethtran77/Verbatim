import { ChangeEvent, KeyboardEvent } from 'react';

import ScheduleIcon from '@mui/icons-material/Schedule';
import FemaleIcon from '@mui/icons-material/Female';
import MaleIcon from '@mui/icons-material/Male';
import GroupIcon from '@mui/icons-material/Group';
import PersonIcon from '@mui/icons-material/Person';
import LoopIcon from '@mui/icons-material/Loop';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import FastForwardIcon from '@mui/icons-material/FastForward';

import Button from '../../../components/Button/Button';
import { Subject, Verb } from '@verbatim/shared/conjugation_race';

import styles from './VerbCard.module.css';
import Card from '../../../components/Card/Card';

export type VerbCardProps = {
    verb: Verb;
    value: string;
    handleChange: (e: ChangeEvent<HTMLInputElement>) => void;
    handleSubmit: () => void;
    handleSkip: () => void;
    correctAnswer?: string;
};

const isFeminine = (s: Subject) => s === 'elle' || s === 'elles';
const isPlural = (s: Subject) => s === 'ils' || s === 'elles' || s === 'nous' || s === 'on' || s === 'vous';

const speak = (text: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'fr-FR';
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
};

const VerbCard = ({ verb, value, handleChange, handleSubmit, handleSkip, correctAnswer = '' }: VerbCardProps) => {
    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSubmit();
        }
    };

    const GenderIcon = isFeminine(verb.subject) ? FemaleIcon : MaleIcon;
    const PluralityIcon = isPlural(verb.subject) ? GroupIcon : PersonIcon;
    const genderTitle = isFeminine(verb.subject) ? 'Feminine' : 'Masculine';
    const pluralityTitle = isPlural(verb.subject) ? 'Plural' : 'Singular';

    return (
        <Card padding={0}>
            <header className={styles.header}>
                <ScheduleIcon fontSize="small" />
                <span>{verb.tense.display}</span>
            </header>

            <div className={styles.body}>
                <div className={styles.subjectRow}>
                    <span className={styles.subject}>{verb.subject}</span>
                    <span className={styles.genderBadge} title={genderTitle} aria-label={genderTitle}>
                        <GenderIcon />
                    </span>
                    <span className={styles.pluralityIcon} title={pluralityTitle} aria-label={pluralityTitle}>
                        <PluralityIcon />
                    </span>
                    {verb.pronominal && (
                        <span className={styles.pluralityIcon} title="Pronominal" aria-label="Pronominal">
                            <LoopIcon />
                        </span>
                    )}
                </div>

                <input
                    className={styles.input}
                    type="text"
                    value={value}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    placeholder="Entrez la forme correcte..."
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    aria-label="Verb input"
                    autoFocus
                />

                <div className={styles.verbRow}>
                    <span className={styles.verb}>{verb.infinitive}</span>
                    <button
                        type="button"
                        className={styles.audioButton}
                        onClick={() => speak(verb.infinitive)}
                        aria-label="Pronounce verb"
                    >
                        <VolumeUpIcon />
                    </button>
                </div>

                {correctAnswer && (
                    <div className={styles.correctAnswer}>
                        Correct answer: <strong>{correctAnswer}</strong>
                    </div>
                )}

                <div className={styles.actions}>
                    <Button
                        text="Skip"
                        type="clear"
                        onClick={handleSkip}
                        icon={<FastForwardIcon />}
                        align="center"
                    />
                    <Button
                        text="Submit"
                        type="yellow"
                        onClick={handleSubmit}
                        icon={<ArrowForwardIcon />}
                        align="center"
                    />
                </div>
            </div>
        </Card>
    );
};

export default VerbCard;
