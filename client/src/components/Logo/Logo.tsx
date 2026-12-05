import styles from './Logo.module.css';

type LogoProps = {
  /** `big` is the landing-page hero; `tiny` sits in the top bar. */
  size?: 'big' | 'tiny';
};

/**
 * The wordmark: lowercase "verbatim" whose i is dotted with an upside-down triangle. The i is the
 * dotless ı, so the triangle needs nothing behind it to hide the font's own dot and sits on any
 * background. It takes its size and colour from the surrounding text.
 */
const Wordmark = () => (
  <span className={styles.wordmark} aria-hidden="true">
    verbat
    <span className={styles.i}>
      ı<span className={styles.dotAnchor}><span className={styles.dot} /></span>
    </span>
    m
  </span>
);

/**
 * The Verbatim mark ("On parle"): the wordmark in a plum speech bubble, answered by a yellow
 * bubble that is typing. The top bar shows the wordmark alone.
 */
const Logo = ({ size = 'big' }: LogoProps) => {
  if (size === 'tiny') {
    return (
      <div className={styles.tiny} role="img" aria-label="Verbatim">
        <Wordmark />
      </div>
    );
  }

  return (
    <div className={styles.big} role="img" aria-label="Verbatim">
      <div className={styles.bigInner}>
        <svg className={styles.reply} viewBox="290 6 206 190" aria-hidden="true">
          <path d="M440 36 496 6 470 82z" />
          <circle cx="382" cy="104" r="92" />
          <circle className={styles.typingDot} cx="346" cy="62" r="8" />
          <circle className={styles.typingDot} cx="378" cy="62" r="8" />
          <circle className={styles.typingDot} cx="410" cy="62" r="8" />
        </svg>
        <div className={styles.speech}>
          <span className={styles.bar}>
            <Wordmark />
          </span>
          <svg className={styles.tail} viewBox="0 0 122 73" aria-hidden="true">
            <path d="M46 0H122L36 73z" />
          </svg>
        </div>
      </div>
    </div>
  );
};

export default Logo;
