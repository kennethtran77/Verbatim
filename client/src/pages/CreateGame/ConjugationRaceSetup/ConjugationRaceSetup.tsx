import { FormEvent, useState } from 'react';

import Button from '../../../components/Button/Button';
import NotebookPaper from '../../GamePage/ConjugationRaceGame/NotebookPaper/NotebookPaper';
import { Duration } from '@verbatim/shared/game';
import { TenseValue } from '@verbatim/shared/tenses';
import { formatDurationShort } from '../../../utils/formatDuration';
import { GameSetup } from '../game_setup';

import styles from './ConjugationRaceSetup.module.css';

type TenseOption = { value: TenseValue; name: string; example: string };
type Mood = { name: string; gloss: string; tenses: TenseOption[] };

/** Tenses grouped by mood, each with a sample conjugation of "parler" so the tenses read apart at a glance. */
const INDICATIF: Mood = {
  name: 'Indicatif',
  gloss: 'what is, was or will be',
  tenses: [
    { value: 'PRESENT', name: 'Présent', example: 'je parle' },
    { value: 'PASSE_COMPOSE', name: 'Passé composé', example: 'j’ai parlé' },
    { value: 'IMPARFAIT', name: 'Imparfait', example: 'je parlais' },
    { value: 'PASSE_SIMPLE', name: 'Passé simple', example: 'je parlai' },
    { value: 'PLUS_QUE_PARFAIT', name: 'Plus-que-parfait', example: 'j’avais parlé' },
  ],
};

const OTHER_MOODS: Mood[] = [
  {
    name: 'Conditionnel',
    gloss: 'what would be',
    tenses: [{ value: 'CONDITIONNEL_PRESENT', name: 'Présent', example: 'je parlerais' }],
  },
  {
    name: 'Subjonctif',
    gloss: 'wishes, doubts, feelings',
    tenses: [
      { value: 'SUBJONCTIF_PRESENT', name: 'Présent', example: 'que je parle' },
      { value: 'SUBJONCTIF_IMPARFAIT', name: 'Imparfait', example: 'que je parlasse' },
    ],
  },
  {
    name: 'Impératif',
    gloss: 'commands',
    tenses: [{ value: 'IMPERATIF_PRESENT', name: 'Présent', example: 'parle !' }],
  },
];

/** Indicatif fills the first column; the other moods share the second. */
const COLUMNS: Mood[][] = [[INDICATIF], OTHER_MOODS];
const ALL_TENSES = [INDICATIF, ...OTHER_MOODS].flatMap(mood => mood.tenses.map(t => t.value));

const PRESETS: { label: string; tenses: TenseValue[] }[] = [
  { label: 'the basics', tenses: ['PRESENT'] },
  { label: 'the past', tenses: ['PASSE_COMPOSE', 'IMPARFAIT'] },
  { label: 'everything', tenses: ALL_TENSES },
];

const DURATIONS: Duration[] = [
  { minutes: 0, seconds: 30 },
  { minutes: 1, seconds: 0 },
  { minutes: 1, seconds: 30 },
  { minutes: 2, seconds: 0 },
  { minutes: 5, seconds: 0 },
];

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 30;

/** The red-pen tick that marks a chosen tense. It mounts when ticked, so it draws itself. */
const Tick = () => (
  <svg className={styles.tick} width="34" height="30" viewBox="0 0 34 30" aria-hidden="true">
    <path d="M4 16l8 8L31 3" />
  </svg>
);

/** The red-pen loop drawn around the chosen round length. */
const Circle = () => (
  <svg className={styles.circle} viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
    <path d="M52 6C78 5 96 15 95 30 94 47 70 56 47 55 22 54 4 45 5 29 6 15 26 6 58 9" pathLength={1} />
  </svg>
);

/**
 * Conjugation Race's create page, in its own theme: a worksheet you fill in. Tick the tenses,
 * circle a round length, write in the player limit, then hand out the sheet.
 */
const ConjugationRaceSetup = ({ name, description, onCreate }: GameSetup) => {
  const [chosen, setChosen] = useState<TenseValue[]>(['PRESENT']);
  const [durationIndex, setDurationIndex] = useState(2);
  const [maxPlayers, setMaxPlayers] = useState(MAX_PLAYERS);
  const [keepOne, setKeepOne] = useState(false);

  const toggleTense = (tense: TenseValue) => {
    if (chosen.includes(tense)) {
      if (chosen.length === 1) {
        setKeepOne(true);
        return;
      }
      setChosen(chosen.filter(t => t !== tense));
    } else {
      setChosen([...chosen, tense]);
    }
    setKeepOne(false);
  };

  const pickPreset = (tenses: TenseValue[]) => {
    setChosen(tenses);
    setKeepOne(false);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Sent in the sheet's order, whatever order they were ticked in.
    onCreate({
      duration: DURATIONS[durationIndex],
      maxPlayers,
      tenses: ALL_TENSES.filter(t => chosen.includes(t)),
    });
  };

  const tenseCount = keepOne
    ? 'Keep at least one tense ticked'
    : `${chosen.length} ${chosen.length === 1 ? 'tense' : 'tenses'} ticked`;

  return (
    <div className={styles.desk}>
      <div className={styles.sticky} role="note" aria-label="Round length">
        <span className={styles.stickyLabel}>Round</span>
        <span className={styles.stickyValue}>{formatDurationShort(DURATIONS[durationIndex])}</span>
      </div>

      <NotebookPaper className={styles.sheet} lineGap={36} margin={104}>
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.title}>
            <span className={styles.eyebrow}>Fiche d’exercice</span>
            <h1>{name}</h1>
            <span className={styles.doubleUnderline} aria-hidden="true" />
            <p>{description} Set up the sheet, then share the code.</p>
          </div>

          <section className={styles.part} aria-labelledby="tenses-heading">
            <div className={styles.partHead}>
              <h2 id="tenses-heading" className={styles.partTitle}>
                <span className={styles.number} aria-hidden="true">1.</span>
                Tick the tenses to practise
              </h2>
              <div className={styles.presets}>
                <span>Quick pick:</span>
                {PRESETS.map(preset => (
                  <button key={preset.label} type="button" className={styles.preset} onClick={() => pickPreset(preset.tenses)}>
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.columns}>
              {COLUMNS.map((moods, i) => (
                <div key={i} className={styles.column}>
                  {moods.map(mood => (
                    <fieldset key={mood.name} className={styles.mood}>
                      <legend className={styles.moodHead}>
                        <span className={styles.moodName}>{mood.name}</span>
                        <span className={styles.moodGloss}>{mood.gloss}</span>
                      </legend>
                      {mood.tenses.map(tense => {
                        const checked = chosen.includes(tense.value);
                        return (
                          <label key={tense.value} className={styles.tense}>
                            <input
                              type="checkbox"
                              className={styles.srInput}
                              checked={checked}
                              onChange={() => toggleTense(tense.value)}
                            />
                            <span className={styles.box} aria-hidden="true">{checked && <Tick />}</span>
                            <span className={styles.tenseName}>{tense.name}</span>
                            <span className={checked ? styles.example : `${styles.example} ${styles.exampleOff}`}>{tense.example}</span>
                          </label>
                        );
                      })}
                    </fieldset>
                  ))}
                </div>
              ))}
            </div>

            <span className={styles.count} role="status">{tenseCount}</span>
          </section>

          <fieldset className={styles.part}>
            <legend className={`${styles.partTitle} ${styles.partLegend}`}>
              <span className={styles.number} aria-hidden="true">2.</span>
              Circle a round length
            </legend>
            <div className={styles.durations}>
              {DURATIONS.map((duration, i) => (
                <label key={i} className={styles.duration}>
                  <input
                    type="radio"
                    name="duration"
                    className={styles.srInput}
                    checked={i === durationIndex}
                    onChange={() => setDurationIndex(i)}
                  />
                  <span className={styles.durationLabel}>
                    {formatDurationShort(duration)}
                    {i === durationIndex && <Circle />}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.part}>
            <legend className={`${styles.partTitle} ${styles.partLegend}`}>
              <span className={styles.number} aria-hidden="true">3.</span>
              How many players at most?
            </legend>
            <div className={styles.players}>
              <button
                type="button"
                className={styles.step}
                aria-label="Fewer players"
                disabled={maxPlayers <= MIN_PLAYERS}
                onClick={() => setMaxPlayers(n => Math.max(MIN_PLAYERS, n - 1))}
              >
                −
              </button>
              <output className={styles.playerCount} aria-label="Most players">{maxPlayers}</output>
              <button
                type="button"
                className={styles.step}
                aria-label="More players"
                disabled={maxPlayers >= MAX_PLAYERS}
                onClick={() => setMaxPlayers(n => Math.min(MAX_PLAYERS, n + 1))}
              >
                +
              </button>
              <span className={styles.playersNote}>players, you included</span>
            </div>
          </fieldset>

          <div className={styles.actions}>
            <Button type="purple" submit text="Hand out the sheet — create game" />
            <span className={styles.aside}>You’ll get a code to share with the class.</span>
          </div>
        </form>
      </NotebookPaper>
    </div>
  );
};

export default ConjugationRaceSetup;
