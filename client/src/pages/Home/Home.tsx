import { SyntheticEvent, useState } from 'react';
import { Link } from 'react-router-dom';

import Button from '../../components/Button/Button';
import GameCodeInput from '../../components/GameCodeInput/GameCodeInput';
import Logo from '../../components/Logo/Logo';
import Modal from '../../components/Modal/Modal';
import Page from '../../components/Page/Page';
import ConjugationRacePreview from '../GamePage/ConjugationRaceGame/ConjugationRacePreview/ConjugationRacePreview';

import { GameMode, GAME_CODE_LENGTH } from '@verbatim/shared/game';
import useJoinByCode from '../../hooks/useJoinByCode.hook';
import { gameModeMetas } from '../../models/gamemodes';

import styles from './Home.module.css';

/** Each game mode previews its own theme on the landing page. */
const renderModePreview = (mode: GameMode) => {
  switch (mode) {
    case 'conjugation-race':
      return <ConjugationRacePreview />;
    default:
      return null;
  }
};

const Home = () => {
  const { join, error, clearError } = useJoinByCode();
  const [gameCode, setGameCode] = useState('');

  const handleJoin = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    void join(gameCode);
  };

  return (
    <Page maxWidth={1160} padding="40px 40px 64px">
      <Modal title="Failed to join game..." active={Boolean(error)} onClose={clearError}>{error}</Modal>

      <div className={styles.layout}>
        <section className={styles.hero}>
          <Logo />

          <div className={styles.actions}>
            <h1 className={styles.tagline}>Live French games with friends.</h1>
            <div>
              <Button text="Create a game" type="purple" link="/create" accent />
            </div>

            <form className={styles.join} onSubmit={handleJoin}>
              <label className={styles.joinLabel} htmlFor="home-game-code">Got a code?</label>
              <div className={styles.joinRow}>
                <GameCodeInput
                  length={GAME_CODE_LENGTH}
                  value={gameCode}
                  onChange={setGameCode}
                  onComplete={join}
                  id="home-game-code"
                />
                <Button
                  text="Join"
                  type="yellow"
                  onClick={() => void join(gameCode)}
                  disabled={gameCode.length !== GAME_CODE_LENGTH}
                />
              </div>
            </form>
          </div>
        </section>

        <section className={styles.modes} aria-labelledby="modes-heading">
          <div className={styles.modesHeader}>
            <h2 id="modes-heading">Game modes</h2>
          </div>

          <div className={styles.modeGrid}>
            {gameModeMetas.map((meta) => (
              <Link key={meta.value} to="/create" className={styles.modeCard}>
                <div className={styles.modePreview} aria-hidden="true">
                  {renderModePreview(meta.value)}
                </div>
                <div className={styles.modeBody}>
                  <span className={styles.modeBar}>{meta.name}</span>
                  <span className={styles.modeDescription}>{meta.description}</span>
                  <span className={styles.modePlay}>Play →</span>
                </div>
              </Link>
            ))}

            <div className={styles.moreModes}>
              <span className={styles.moreShapes} aria-hidden="true">
                <span className={styles.moreCircle} />
                <span className={styles.moreBar} />
                <span className={styles.moreTriangle} />
              </span>
              <span>More modes on the way</span>
            </div>
          </div>
        </section>
      </div>
    </Page>
  );
};

export default Home;
