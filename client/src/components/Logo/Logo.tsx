import styles from './Logo.module.css';

type LogoProps = {
  /** `big` is the landing-page hero; `tiny` sits in the top bar. */
  size?: 'big' | 'tiny';
};

/** The Verbatim mark: a grey circle behind a lilac bar, with a yellow triangle in front. */
const Logo = ({ size = 'big' }: LogoProps) => {
  if (size === 'tiny') {
    return (
      <div className={styles.tiny} role="img" aria-label="Verbatim">
        <span className={styles.tinyCircle} />
        <span className={styles.tinyBar} aria-hidden="true">Verbatim</span>
        <span className={styles.tinyTriangle} />
      </div>
    );
  }

  return (
    <div className={styles.big} role="img" aria-label="Verbatim">
      <div className={styles.bigInner}>
        <span className={styles.circle} />
        <span className={styles.bar} aria-hidden="true">Verbatim</span>
        <span className={styles.triangle} />
      </div>
    </div>
  );
};

export default Logo;
