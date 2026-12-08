import { ChangeEvent, CSSProperties, FormEvent, KeyboardEvent } from 'react';

import { Subject, Verb } from '@verbatim/shared/conjugation_race';
import { AnswerRecord } from '../../../../api/game_store';
import Button from '../../../../components/Button/Button';
import NotebookPaper from '../NotebookPaper/NotebookPaper';
import useUntil from '../../../../hooks/useUntil.hook';

import styles from './Exercise.module.css';

export type ExerciseProps = {
  verb: Verb;
  /** The number of the current verb in this round. */
  number: number;
  history: AnswerRecord[];
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onSubmit: () => void;
  onSkip: () => void;
  /** Skip is unavailable until this time (epoch milliseconds), after a skip. */
  skipAvailableAt: number;
};

const PERSON: Record<Subject, string> = {
  je: '1st person singular',
  tu: '2nd person singular',
  il: '3rd person singular',
  elle: '3rd person singular',
  on: '3rd person singular',
  nous: '1st person plural',
  vous: '2nd person plural',
  ils: '3rd person plural',
  elles: '3rd person plural',
};

const GENDER: Partial<Record<Subject, string>> = {
  il: 'masculine',
  ils: 'masculine',
  elle: 'feminine',
  elles: 'feminine',
};

const speak = (text: string) => {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'fr-FR';
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
};

/** A past answer, marked like corrected homework. New lines animate in; the pen marks draw themselves. */
const AnswerLine = ({ record, number }: { record: AnswerRecord; number: number }) => (
  <li className={styles.answerLine}>
    <span className={styles.lineNumber} aria-hidden="true">{number}.</span>
    <span className={styles.prompt}>{record.verb.subject} ({record.verb.infinitive}) →</span>
    {record.correct ? (
      <>
        <span className={styles.handwriting}>{record.input}</span>
        <svg className={styles.tick} width="24" height="20" viewBox="0 0 26 22" fill="none" role="img" aria-label="correct">
          <path d="M3 12l6 6L23 3" />
        </svg>
      </>
    ) : (
      <>
        {record.input
          ? <span className={`${styles.handwriting} ${styles.struck}`}><span className={styles.srOnly}>wrong: </span>{record.input}</span>
          : <span className={styles.skipped}>skipped</span>}
        <span className={styles.correction}><span className={styles.srOnly}>correct answer: </span>{record.correctAnswer}</span>
      </>
    )}
  </li>
);

const Exercise = ({ verb, number, history, value, onChange, onSubmit, onSkip, skipAvailableAt }: ExerciseProps) => {
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit();
  };

  // Holding a key down counts as one press: Enter checks once, Esc skips once.
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && e.repeat) e.preventDefault();
    if (e.key === 'Escape') {
      e.preventDefault();
      if (!e.repeat) onSkip();
    }
  };

  const skipCoolingDown = useUntil(skipAvailableAt);

  const gender = GENDER[verb.subject];
  const firstHistoryNumber = number - history.length;

  return (
    <div className={styles.sheetStack}>
      <NotebookPaper className={styles.sheet} lineGap={36} margin={70}>
        <div className={styles.title}>
          <h1>{verb.tense.display}</h1>
          <span className={styles.doubleUnderline} aria-hidden="true" />
        </div>

        {history.length > 0 && (
          <ol className={styles.history} aria-label="Your last answers">
            {history.map((record, i) => (
              <AnswerLine key={record.seq} record={record} number={firstHistoryNumber + i} />
            ))}
          </ol>
        )}

        <form className={styles.current} onSubmit={handleSubmit}>
          <div className={styles.blankLine}>
            <span className={`${styles.lineNumber} ${styles.currentNumber}`} aria-hidden="true">{number}.</span>
            <span className={styles.subject}>{verb.subject}</span>
            <label htmlFor="race-answer" className={styles.srOnly}>
              Conjugate {verb.infinitive} for {verb.subject}
            </label>
            <input
              id="race-answer"
              className={styles.blank}
              type="text"
              value={value}
              onChange={onChange}
              onKeyDown={handleKeyDown}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              autoFocus
            />
            <span className={styles.infinitive}>({verb.infinitive})</span>
          </div>

          <div className={styles.hints}>
            <span className={styles.hint}>{PERSON[verb.subject]}</span>
            {gender && <span className={styles.hint}>{gender}</span>}
            {verb.pronominal && <span className={styles.hint}>pronominal</span>}
            <button type="button" className={styles.listen} onClick={() => speak(verb.infinitive)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 5 6 9H2v6h4l5 4z" />
                <path d="M15.5 8.5a5 5 0 0 1 0 7" />
              </svg>
              écouter
            </button>
          </div>

          <div className={styles.actions}>
            <Button type="purple" submit text="Check" trailing="↵" />
            <span className={styles.skip}>
              <Button type="white" text="Skip" trailing="esc" tooltip="Skip this verb (Esc)" onClick={onSkip} disabled={skipCoolingDown} />
              {skipCoolingDown && (
                // Drains over what is left of the cooldown; keyed so each skip starts a full bar.
                <span
                  key={skipAvailableAt}
                  className={styles.cooldown}
                  style={{ '--cooldown': `${Math.max(0, skipAvailableAt - Date.now())}ms` } as CSSProperties}
                  aria-hidden="true"
                />
              )}
            </span>
          </div>
        </form>
      </NotebookPaper>
    </div>
  );
};

export default Exercise;
