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
import { ConjugationRaceView } from "../../../api/game_store";
import { Duration, GameSettings, GameState } from "@verbatim/shared/game";

import styles from './ConjugationRaceGame.module.css';

export type ConjugationRaceGameProps = {
    playerId: string;
    players: Player[];
    gameState: GameState;
    gameCounter: number;
    gameSettings: GameSettings;
    race?: ConjugationRaceView;
    onSubmitAnswer: (answer: string) => Promise<void>;
};

const formatClock = (d: Duration) =>
    `${d.minutes}:${d.seconds < 10 ? '0' : ''}${d.seconds}`;

const ConjugationRaceGame = ({ playerId, players, gameState, gameCounter, gameSettings, race, onSubmitAnswer }: ConjugationRaceGameProps) => {
    const [inputValue, setInputValue] = useState('');
    const handleInputChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setInputValue(e.target.value), []);

    // Flash the result of each new answer; answers already in a resumed snapshot do not flash.
    const lastAnswer = race?.lastAnswer;
    const initialAnswerSeq = useRef(lastAnswer?.seq ?? 0);
    const [responseIndicator, setResponseIndicator] = useState<'correct' | 'incorrect' | ''>('');
    useEffect(() => {
        if (!lastAnswer || lastAnswer.seq <= initialAnswerSeq.current) return;
        setResponseIndicator(lastAnswer.correct ? 'correct' : 'incorrect');
        const timer = setTimeout(() => setResponseIndicator(''), 2000);
        return () => clearTimeout(timer);
    }, [lastAnswer]);

    if (!race) return <LoadingPage />;
    const { currentVerb, leaderboard, verbsSeen, verbsCorrect, verbsIncorrect } = race;
    const correctAnswer = responseIndicator === 'incorrect' ? race.correctAnswer : '';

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
        void onSubmitAnswer(value);
        setInputValue('');
    };

    const minutes = Math.floor(gameCounter / 60);
    const timeLeft: Duration = { minutes, seconds: gameCounter - minutes * 60 };
    const totalDuration = Math.max(1, gameSettings.duration.minutes * 60 + gameSettings.duration.seconds);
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
