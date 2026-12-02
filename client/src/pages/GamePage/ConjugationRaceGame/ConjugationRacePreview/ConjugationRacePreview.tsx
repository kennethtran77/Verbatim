import NotebookPaper from '../NotebookPaper/NotebookPaper';
import styles from './ConjugationRacePreview.module.css';

/** A static glimpse of the race screen, shown on the landing page's mode card. */
const ConjugationRacePreview = () => (
  <NotebookPaper className={styles.preview} lineGap={32} margin={46}>
    <span className={styles.number}>17.</span>
    <span className={styles.previous}>
      je (savoir) → <span className={styles.hand}>sais</span>
      <svg className={styles.tick} width="18" height="15" viewBox="0 0 26 22" fill="none" aria-hidden="true">
        <path d="M3 12l6 6L23 3" />
      </svg>
    </span>
    <span className={styles.current}>
      <span className={styles.subject}>nous</span>
      <span className={styles.answer}>finissons</span>
      <span className={styles.infinitive}>(finir)</span>
    </span>
  </NotebookPaper>
);

export default ConjugationRacePreview;
