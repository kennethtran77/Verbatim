import { useEffect, useMemo } from "react";

import DownloadIcon from '@mui/icons-material/Download';
import GroupIcon from '@mui/icons-material/Group';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import VideogameAssetIcon from '@mui/icons-material/VideogameAsset';
import ScheduleIcon from '@mui/icons-material/Schedule';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import CheckBoxIcon from '@mui/icons-material/CheckBox';
import CheckBoxOutlineBlankIcon from '@mui/icons-material/CheckBoxOutlineBlank';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LogoutIcon from '@mui/icons-material/Logout';

import Button from "../../../components/Button/Button";
import Card from "../../../components/Card/Card";
import Page from "../../../components/Page/Page";
import PageHeading from "../../../components/PageHeading/PageHeading";
import TopBar from "../../../components/TopBar/TopBar";
import TopBarBadge from "../../../components/TopBarBadge/TopBarBadge";
import SectionHeader from "../../../components/SectionHeader/SectionHeader";
import SummaryRow from "../../../components/SummaryRow/SummaryRow";
import Stack from "../../../components/Stack/Stack";
import Cluster from "../../../components/Cluster/Cluster";
import Sidebar from "../../../components/Sidebar/Sidebar";
import Columns from "../../../components/Columns/Columns";

import styles from './GameLobby.module.css';
import { LobbyPlayer } from "@verbatim/shared/player";
import { GameLobbyIO } from "../../../api/game";
import { GameSettings, GameState } from "@verbatim/shared/game";
import { getGameModeName } from "../../../models/gamemodes";
import { formatDurationShort } from "../../../utils/formatDuration";

type GameLobbyProps = {
    gameSettings: GameSettings;
    gameState: GameState;
    gameCode: string;
    playerId: string;
    players: LobbyPlayer[];
    setPlayerReady: (playerId: string) => void;
    timeToStart: number;
    io: GameLobbyIO;
};

const PlayerCard = ({ player, isSelf }: { player: LobbyPlayer; isSelf: boolean }) => {
    const initial = player.username.charAt(0).toUpperCase();
    return (
        <div className={styles.playerCard}>
            <div className={styles.avatar}>{initial}</div>
            <span className={styles.playerName}>
                {player.username}{isSelf && ' (Me)'}
            </span>
            {player.ready && (
                <span className={styles.readyBadge}>
                    <CheckCircleIcon fontSize="small" />
                    <span>Ready</span>
                </span>
            )}
        </div>
    );
};

const GameLobby = ({ gameSettings, gameState, gameCode, playerId, players, setPlayerReady, timeToStart, io }: GameLobbyProps) => {
    useEffect(() => {
        if (io) {
            io.onPlayerReadyChange((playerId: string) => setPlayerReady(playerId));
        }
        return () => {
            if (io) io.unlisten();
        };
    }, [io, setPlayerReady]);

    const isSelfReady: boolean = players.find(p => p.id === playerId)?.ready ?? false;

    const shareUrl = useMemo(() => `${window.location.origin}/join/${gameCode}`, [gameCode]);

    const copy = (text: string) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text).catch(() => {});
        }
    };

    const headingText = gameState === 'waiting' ? 'Waiting for players...' : `Starting in ${timeToStart}`;

    const modeDisplay = getGameModeName(gameSettings.mode);
    const firstTenseDisplay = gameSettings.tenses[0]?.display ?? '—';
    const overflowTenses = Math.max(0, gameSettings.tenses.length - 1);

    return (
        <Page>
            <TopBar right={<TopBarBadge icon={<DownloadIcon fontSize="small" />} label="Game Lobby" />} />

            <Stack gap={28}>
                <PageHeading
                    icon={<GroupIcon />}
                    title={headingText}
                    subtitle="Share the game code to invite others!"
                />

                <Sidebar sideWidth="300px" contentMin="60%" gap={24}>
                <Card as="section" padding={28}>
                    <Columns ratios={[1, 1.4]} gap={24} minWidth="240px">
                        <Stack gap={12}>
                            <div className={styles.playersHeader}>
                                PLAYERS ({players.length}/{gameSettings.maxPlayers})
                            </div>
                            <Stack gap={8}>
                                {players.map((p) => (
                                    <PlayerCard
                                        key={p.id}
                                        player={p}
                                        isSelf={p.id === playerId}
                                    />
                                ))}
                            </Stack>
                        </Stack>

                        <Stack gap={16} className={styles.codeCol}>
                            <Stack gap={12} className={styles.codeBlock}>
                                <div className={styles.codeLabel}>GAME CODE</div>
                                <Cluster justify="space-between" gap={12}>
                                    <div className={styles.codeText}>{gameCode}</div>
                                    <button type="button" className={styles.copyButton} onClick={() => copy(gameCode)}>
                                        <ContentCopyIcon fontSize="small" />
                                        <span>Copy</span>
                                    </button>
                                </Cluster>
                            </Stack>

                            <div className={styles.divider}>
                                <span>or</span>
                            </div>

                            <Stack gap={10} className={styles.shareBlock}>
                                <div className={styles.shareLabel}>Share the link</div>
                                <Cluster gap={8} className={styles.shareInput} wrap={false}>
                                    <span className={styles.shareUrl}>{shareUrl}</span>
                                    <button type="button" className={styles.copyIconButton} onClick={() => copy(shareUrl)} aria-label="Copy link">
                                        <ContentCopyIcon fontSize="small" />
                                    </button>
                                </Cluster>
                            </Stack>
                        </Stack>
                    </Columns>
                </Card>

                <Stack gap={16}>
                    <Card padding={24}>
                        <Stack gap={8}>
                            <SectionHeader icon={<VideogameAssetIcon />} title="Game Settings" />
                            <Stack gap={0}>
                                <SummaryRow icon={<VideogameAssetIcon />} value={modeDisplay} />
                                <SummaryRow
                                    icon={<ScheduleIcon />}
                                    value={formatDurationShort(gameSettings.duration)}
                                    label="Game Duration"
                                />
                                <SummaryRow
                                    icon={<GroupIcon />}
                                    value={gameSettings.maxPlayers}
                                    label="Max Players"
                                />
                                <SummaryRow
                                    icon={<MenuBookIcon />}
                                    value={firstTenseDisplay}
                                    label="Tenses"
                                    trailing={overflowTenses > 0 && (
                                        <span className={styles.morePill}>+{overflowTenses} more</span>
                                    )}
                                />
                            </Stack>
                        </Stack>
                    </Card>

                    <Stack gap={10} className={styles.callout}>
                        <Cluster gap={8} className={styles.calloutHeader}>
                            <span>When everyone is ready</span>
                        </Cluster>
                        <p className={styles.calloutText}>
                            The game will begin automatically once all players are ready.
                        </p>
                        <Button
                            text={isSelfReady ? "Ready!" : "I'm Ready!"}
                            type="yellow"
                            icon={isSelfReady ? <CheckBoxIcon /> : <CheckBoxOutlineBlankIcon />}
                            disabled={isSelfReady}
                            onClick={() => io.emitSetReady()}
                            align="center"
                        />
                    </Stack>
                </Stack>
            </Sidebar>

                <Cluster justify="center">
                    <Button text="Leave Lobby" link="/" icon={<LogoutIcon />} type="purple" />
                </Cluster>
            </Stack>
        </Page>
    );
};

export default GameLobby;
