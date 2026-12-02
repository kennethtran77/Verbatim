import { useEffect, useMemo, useRef, useState } from "react";

import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import VideogameAssetIcon from '@mui/icons-material/VideogameAsset';

import Button from "../../../components/Button/Button";
import Card from "../../../components/Card/Card";
import Cluster from "../../../components/Cluster/Cluster";
import Page from "../../../components/Page/Page";
import PageHeading from "../../../components/PageHeading/PageHeading";
import SectionHeader from "../../../components/SectionHeader/SectionHeader";
import Sidebar from "../../../components/Sidebar/Sidebar";
import Stack from "../../../components/Stack/Stack";
import TopBar from "../../../components/TopBar/TopBar";
import TopBarBadge from "../../../components/TopBarBadge/TopBarBadge";
import NotebookPaper from "../ConjugationRaceGame/NotebookPaper/NotebookPaper";

import styles from './GameLobby.module.css';
import { GamePlayer } from "../../../api/game_store";
import { useServices } from "../../../contexts/services";
import { countdownTick, playerJoined } from "../../../sound/shell_sounds";
import { GameSettings, GameState } from "@verbatim/shared/game";
import { getGameModeName } from "../../../models/gamemodes";
import { formatDurationShort } from "../../../utils/formatDuration";

type GameLobbyProps = {
  gameSettings: GameSettings;
  gameState: GameState;
  gameCode: string;
  playerId: string;
  players: GamePlayer[];
  timeToStart: number;
  onReady: () => void;
};

/** Players take the logo's shapes and colours in turn. */
const AVATAR_STYLES = [styles.avatarCircle, styles.avatarSquare, styles.avatarArch];

const PlayerRow = ({ player, isSelf, index }: { player: GamePlayer; isSelf: boolean; index: number }) => (
  <li className={styles.player}>
    <span className={`${styles.avatar} ${AVATAR_STYLES[index % AVATAR_STYLES.length]}`} aria-hidden="true">
      {player.username.charAt(0).toUpperCase()}
    </span>
    <span className={styles.playerName}>
      {player.username}{isSelf && ' (You)'}
    </span>
    {player.ready ? (
      <span className={styles.ready}>
        <svg className={styles.readyTick} width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 12l5 5L20 6" />
        </svg>
        Ready
      </span>
    ) : (
      <span className={styles.notReady}>Not ready</span>
    )}
  </li>
);

const GameLobby = ({ gameSettings, gameState, gameCode, playerId, players, timeToStart, onReady }: GameLobbyProps) => {
  const isSelfReady: boolean = players.find(p => p.id === playerId)?.ready ?? false;
  const shareUrl = useMemo(() => `${window.location.origin}/join/${gameCode}`, [gameCode]);
  const [copied, setCopied] = useState(false);
  const sound = useServices().getSound();

  // A pop when someone joins after you arrived, not for the players already here.
  const playerCount = useRef(players.length);
  useEffect(() => {
    if (players.length > playerCount.current) sound.play(playerJoined);
    playerCount.current = players.length;
  }, [players.length, sound]);

  // Ticks for the last three seconds of the countdown.
  useEffect(() => {
    if (gameState === 'starting' && timeToStart >= 1 && timeToStart <= 3) {
      sound.play(countdownTick(timeToStart === 1));
    }
  }, [gameState, timeToStart, sound]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copyLink = () => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(shareUrl).then(() => setCopied(true), () => {});
  };

  const modeName = getGameModeName(gameSettings.mode);
  const openSeats = Math.max(0, gameSettings.maxPlayers - players.length);

  // Each new countdown number remounts, so it drops in.
  const title = gameState === 'waiting'
    ? 'Waiting for players…'
    : <>Starting in <span key={timeToStart} className={styles.countdown}>{timeToStart}</span></>;

  return (
    <Page maxWidth={1160} padding="24px 40px 56px">
      <Stack gap={32}>
        <TopBar
          right={
            <Cluster gap={16}>
              <TopBarBadge icon={<VideogameAssetIcon fontSize="small" />} label={modeName} />
              <Button text="Leave" link="/" type="clear" />
            </Cluster>
          }
        />

        <div className={styles.heading}>
          <PageHeading
            title={title}
            subtitle="Share the code. The game starts when everyone is ready."
          />
        </div>

        <Sidebar sideWidth="320px" contentMin="60%" gap={32}>
          <Stack gap={32}>
            <section className={styles.codeSection} aria-label="Game code">
              <Stack gap={12}>
                <SectionHeader icon={<VideogameAssetIcon />} title="Game code" />
                <div className={styles.codeTiles} aria-label={gameCode.split('').join(' ')}>
                  {gameCode.split('').map((char, i) => (
                    <span key={i} className={styles.codeTile} aria-hidden="true">{char}</span>
                  ))}
                </div>
              </Stack>
              <div className={styles.share}>
                <Button
                  text={copied ? 'Link copied' : 'Copy invite link'}
                  icon={<ContentCopyIcon />}
                  type="white"
                  align="center"
                  onClick={copyLink}
                />
                <span className={styles.shareUrl}>{shareUrl}</span>
              </div>
            </section>

            <Card as="section" padding="22px 24px">
              <Stack gap={14}>
                <div className={styles.playersHeader}>
                  <h2>Players</h2>
                  <span>{players.length} of {gameSettings.maxPlayers}</span>
                </div>
                <ul className={styles.players}>
                  {players.map((p, i) => (
                    <PlayerRow key={p.id} player={p} isSelf={p.id === playerId} index={i} />
                  ))}
                  {openSeats > 0 && (
                    <li className={`${styles.player} ${styles.openSeat}`}>
                      <span className={styles.openAvatar} aria-hidden="true" />
                      {openSeats === 1 ? '1 open seat' : `${openSeats} open seats`}
                    </li>
                  )}
                </ul>
              </Stack>
            </Card>
          </Stack>

          <Stack gap={24}>
            <Card as="section" padding={0}>
              <NotebookPaper className={styles.modeStrip} lineGap={22} margin={30} />
              <div className={styles.settings}>
                <h2 className={styles.modeBar}>{modeName}</h2>
                <dl className={styles.settingsList}>
                  <dt>Duration</dt>
                  <dd>{formatDurationShort(gameSettings.duration)}</dd>
                  <dt>Max players</dt>
                  <dd>{gameSettings.maxPlayers}</dd>
                  <dt>Tenses</dt>
                  <dd>{gameSettings.tenses.map(t => t.display).join(', ') || '—'}</dd>
                </dl>
              </div>
            </Card>

            <Stack gap={12}>
              <p className={styles.readyText}>The countdown starts once every player is ready.</p>
              <Button
                text={isSelfReady ? "You're ready" : "I'm ready"}
                type="purple"
                disabled={isSelfReady}
                onClick={onReady}
              />
            </Stack>
          </Stack>
        </Sidebar>
      </Stack>
    </Page>
  );
};

export default GameLobby;
