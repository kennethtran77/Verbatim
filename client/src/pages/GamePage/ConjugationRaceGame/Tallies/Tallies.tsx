import styles from './Tallies.module.css';

type TalliesProps = {
  correct: number;
  incorrect: number;
  seen: number;
};

/** Marks drawn before the count switches to a plain number only. */
const MAX_MARKS = 25;

/** Tally marks in groups of five: four strokes and a diagonal through them. */
const TallyMarks = ({ count, tone }: { count: number; tone: 'ink' | 'red' }) => {
  const marks = Math.min(count, MAX_MARKS);
  const groups = Math.ceil(marks / 5);
  const width = Math.max(1, groups) * 46;
  const paths: string[] = [];
  for (let g = 0; g < groups; g++) {
    const x = g * 46;
    const inGroup = Math.min(5, marks - g * 5);
    for (let i = 0; i < Math.min(4, inGroup); i++) {
      paths.push(`M${x + 4 + i * 8} 3v24`);
    }
    if (inGroup === 5) paths.push(`M${x} 22L${x + 33} 6`);
  }

  return (
    <svg className={`${styles.marks} ${styles[tone]}`} width={width} height="28" viewBox={`0 0 ${width} 30`} fill="none" aria-hidden="true">
      {paths.map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
};

/** Your running score as tally marks on a slip of paper. */
const Tallies = ({ correct, incorrect, seen }: TalliesProps) => (
  <section className={styles.slip} aria-label="Your answers">
    <div className={styles.row}>
      <span className={styles.label}>Correct</span>
      <TallyMarks count={correct} tone="ink" />
      <span className={styles.count}>{correct}</span>
    </div>
    <div className={styles.row}>
      <span className={styles.label}>Wrong</span>
      <TallyMarks count={incorrect} tone="red" />
      <span className={styles.count}>{incorrect}</span>
    </div>
    <div className={styles.row}>
      <span className={styles.label}>Seen</span>
      <span className={styles.hand}>{seen} {seen === 1 ? 'verb' : 'verbs'}</span>
    </div>
  </section>
);

export default Tallies;
