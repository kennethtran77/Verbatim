import { ChangeEvent, useCallback, useEffect, useRef, useState } from "react";

import VideogameAssetIcon from '@mui/icons-material/VideogameAsset';
import SettingsIcon from '@mui/icons-material/Settings';
import TimerIcon from '@mui/icons-material/Timer';

import Page from "../../../components/Page/Page";
import TopBar from "../../../components/TopBar/TopBar";
import TopBarBadge from "../../../components/TopBarBadge/TopBarBadge";
import StatsCard from "../../../components/StatsCard/StatsCard";
import LeaderboardCard from "../../../components/LeaderboardCard/LeaderboardCard";
import ProgressBar from "../../../components/ProgressBar/ProgressBar";
import Stack from "../../../components/Stack/Stack";
import Sidebar from "../../../components/Sidebar/Sidebar";
import LoadingPage from "../../LoadingPage/LoadingPage";
import GameEndPage from "../GameEndPage";
import VerbCard from "./VerbCard";

import { Player } from "@verbatim/shared/player";
import { ConjugationRaceIO } from "../../../api/conjugation_race";
import { AnswerResult, LeaderboardValue, Verb } from "@verbatim/shared/conjugation_race";
import { ConjugationRaceSnapshot, Duration, GameSettings, GameState } from "@verbatim/shared/game";
import Response from "@verbatim/shared/response";

import styles from './ConjugationRaceGame.module.css';

export type ConjugationRaceGameProps = {
    playerId: string;
    players: Player[];
    io: ConjugationRaceIO;
    gameState: GameState;
    gameCounter: number;
    gameSettings: GameSettings;
    firstVerb?: Verb;
    snapshot?: ConjugationRaceSnapshot;
};

const formatClock = (d: Duration) =>
    `${d.minutes}:${d.seconds < 10 ? '0' : ''}${d.seconds}`;

const ConjugationRaceGame = ({ playerId, players, io, gameState, gameCounter, gameSettings, firstVerb, snapshot }: ConjugationRaceGameProps) => {
    const [leaderboard, setLeaderboard] = useState<LeaderboardValue[]>(
        snapshot?.leaderboard ?? players.map((player: Player) => ({ playerName: player.username, score: 0 }))
    );
    const [verbsSeen, setVerbsSeen] = useState(snapshot?.verbsSeen ?? 1);
    const [verbsCorrect, setVerbsCorrect] = useState(snapshot?.verbsCorrect ?? 0);
    const [verbsIncorrect, setVerbsIncorrect] = useState(snapshot?.verbsIncorrect ?? 0);
    const [currentVerb, setCurrentVerb] = useState<Verb | undefined>(firstVerb);

    const [inputValue, setInputValue] = useState('');
    const handleInputChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setInputValue(e.target.value), []);

    const [timeLeft, setTimeLeft] = useState<Duration>({ minutes: 0, seconds: 0 });
    const totalDurationRef = useRef(gameSettings.duration.minutes * 60 + gameSettings.duration.seconds);

    const [responseIndicator, setResponseIndicator] = useState<'correct' | 'incorrect' | ''>('');
    const responseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => {
        if (responseTimeoutRef.current) clearTimeout(responseTimeoutRef.current);
    }, []);
    const [correctAnswer, setCorrectAnswer] = useState<string>('');

    useEffect(() => {
        if (io) {
            io.onLeaderboardChange((newLeaderboard: LeaderboardValue[]) => setLeaderboard(newLeaderboard));
            io.onVerbsSeenChange((newVerbsSeen: number) => setVerbsSeen(newVerbsSeen));
            io.onVerbsCorrectChange((newVerbsCorrect: number) => setVerbsCorrect(newVerbsCorrect));
            io.onVerbsIncorrectChange((answer: string, newVerbsIncorrect: number) => {
                setCorrectAnswer(answer);
                setVerbsIncorrect(newVerbsIncorrect);
            });
        }
    }, [io]);

    useEffect(() => {
        if (firstVerb) setCurrentVerb(firstVerb);
    }, [firstVerb]);

    // Flash response indicator and clear after 2s
    const flashIndicator = useCallback((indicator: 'correct' | 'incorrect') => {
        if (responseTimeoutRef.current) clearTimeout(responseTimeoutRef.current);
        setResponseIndicator(indicator);
        responseTimeoutRef.current = setTimeout(() => {
            setResponseIndicator('');
            setCorrectAnswer('');
        }, 2000);
    }, []);

    useEffect(() => {
        if (correctAnswer) flashIndicator('incorrect');
    }, [correctAnswer, flashIndicator]);

    useEffect(() => {
        if (verbsCorrect) flashIndicator('correct');
    }, [verbsCorrect, flashIndicator]);

    // Track total duration as the max counter value we've seen so far
    useEffect(() => {
        if (gameCounter > totalDurationRef.current) {
            totalDurationRef.current = gameCounter;
        }
        const minutes = Math.floor(gameCounter / 60);
        const seconds = gameCounter - minutes * 60;
        setTimeLeft({ minutes, seconds });
    }, [gameCounter]);

    if (!io || !currentVerb) return <LoadingPage />;

    const playerName = (players.find((player: Player) => player.id === playerId) as Player).username;

    if (gameState === 'ending') {
        return (
            <GameEndPage
                leaderboard={leaderboard}
                playerName={playerName}
                gameSettings={gameSettings}
                playerCount={players.length}
            />
        );
    }

    const handleSubmit = (value: string) => {
        io.emitSubmitAnswer(value).then((submitRes: Response<AnswerResult>) => {
            if (!submitRes.data) return;
            setCurrentVerb(submitRes.data.nextVerb);
        });
        setInputValue('');
    };

    const totalDuration = Math.max(1, totalDurationRef.current);
    const elapsed = Math.max(0, totalDuration - gameCounter);

    return (
        <Page>
            <TopBar
                center={
                    <div className={styles.timerPill}>
                        <TimerIcon fontSize="small" />
                        <span>{formatClock(timeLeft)}</span>
                    </div>
                }
                right={
                    <TopBarBadge
                        icon={<VideogameAssetIcon fontSize="small" />}
                        label="Conjugation Race"
                        trailing={<SettingsIcon fontSize="small" />}
                    />
                }
            />

            <Sidebar sideWidth="280px" contentMin="60%" gap={24} className={styles.gridSpacing}>
                <VerbCard
                    verb={currentVerb}
                    value={inputValue}
                    handleChange={handleInputChange}
                    handleSubmit={() => handleSubmit(inputValue)}
                    handleSkip={() => handleSubmit('')}
                    correctAnswer={correctAnswer}
                />

                <Stack gap={16}>
                    <StatsCard
                        seen={verbsSeen}
                        correct={verbsCorrect}
                        incorrect={verbsIncorrect}
                        highlightCorrect={responseIndicator === 'correct'}
                        highlightIncorrect={responseIndicator === 'incorrect'}
                    />
                    <LeaderboardCard leaderboard={leaderboard} playerName={playerName} />
                </Stack>
            </Sidebar>

            <div className={styles.progressRow}>
                <span className={styles.progressLabel}>Progress</span>
                <div className={styles.progressBarWrap}>
                    <ProgressBar value={elapsed} max={totalDuration} />
                </div>
                <span className={styles.progressCount}>{verbsSeen} {verbsSeen === 1 ? 'verb' : 'verbs'}</span>
            </div>
        </Page>
    );
};

export default ConjugationRaceGame;
