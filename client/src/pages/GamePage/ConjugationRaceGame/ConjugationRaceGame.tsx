import { ChangeEvent, useCallback, useEffect, useRef, useState } from "react";

import VideogameAssetIcon from '@mui/icons-material/VideogameAsset';

import Page from "../../../components/Page/Page";
import Sidebar from "../../../components/Sidebar/Sidebar";
import Stack from "../../../components/Stack/Stack";
import TopBar from "../../../components/TopBar/TopBar";
import TopBarBadge from "../../../components/TopBarBadge/TopBarBadge";
import LoadingPage from "../../LoadingPage/LoadingPage";
import GameEndPage from "../GameEndPage";
import Bulletin from "./Bulletin/Bulletin";
import Exercise from "./Exercise/Exercise";
import Ruler from "./Ruler/Ruler";
import StickyTimer from "./StickyTimer/StickyTimer";
import Tallies from "./Tallies/Tallies";

import { Player } from "@verbatim/shared/player";
import { canSubmit, ConjugationRaceView } from "../../../api/game_store";
import { GameSettings, GameState } from "@verbatim/shared/game";
import { getGameModeName } from "../../../models/gamemodes";
import { useServices } from "../../../contexts/services";
import { gameEnd } from "../../../sound/shell_sounds";
import { clockTick, correctAnswer, wrongAnswer } from "./sounds";

export type ConjugationRaceGameProps = {
  playerId: string;
  players: Player[];
  gameState: GameState;
  gameCounter: number;
  gameSettings: GameSettings;
  race?: ConjugationRaceView;
  onSubmitAnswer: (answer: string) => Promise<void>;
};

/**
 * The Conjugation Race theme: a notebook exercise on the desk, a report card for standings,
 * tally marks for your score, a sticky-note clock and a ruler for time used.
 */
const ConjugationRaceGame = ({ playerId, players, gameState, gameCounter, gameSettings, race, onSubmitAnswer }: ConjugationRaceGameProps) => {
  const [inputValue, setInputValue] = useState('');
  const handleInputChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setInputValue(e.target.value), []);
  const sound = useServices().getSound();

  // Each new answer is marked by ear. Answers already in a resumed snapshot stay quiet.
  const lastAnswer = race?.lastAnswer;
  const heardSeq = useRef(lastAnswer?.seq ?? 0);
  useEffect(() => {
    if (!lastAnswer || lastAnswer.seq <= heardSeq.current) return;
    heardSeq.current = lastAnswer.seq;
    sound.play(lastAnswer.correct ? correctAnswer : wrongAnswer);
  }, [lastAnswer, sound]);

  // A clock tick for each of the last five seconds.
  useEffect(() => {
    if (gameState === 'active' && gameCounter >= 1 && gameCounter <= 5) sound.play(clockTick);
  }, [gameState, gameCounter, sound]);

  // A chime when the round ends while you are playing it, not when you return to a finished game.
  const previousState = useRef(gameState);
  useEffect(() => {
    if (previousState.current === 'active' && gameState === 'ending') sound.play(gameEnd);
    previousState.current = gameState;
  }, [gameState, sound]);

  if (!race) return <LoadingPage />;
  const { currentVerb, leaderboard, verbsSeen, verbsCorrect, verbsIncorrect, history } = race;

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

  // Check with an empty box does nothing: skipping is always deliberate. A refused submit keeps what was typed.
  const handleCheck = () => {
    if (inputValue.trim() === '' || !canSubmit(race, inputValue)) return;
    void onSubmitAnswer(inputValue);
    setInputValue('');
  };

  const handleSkip = () => {
    if (!canSubmit(race, '')) return;
    void onSubmitAnswer('');
    setInputValue('');
  };

  const totalDuration = Math.max(1, gameSettings.duration.minutes * 60 + gameSettings.duration.seconds);
  const elapsed = Math.max(0, totalDuration - gameCounter);

  return (
    <Page maxWidth={1200} padding="24px 32px 36px">
      <Stack gap={26}>
        <TopBar
          center={<StickyTimer secondsLeft={gameCounter} />}
          right={<TopBarBadge icon={<VideogameAssetIcon fontSize="small" />} label={getGameModeName(gameSettings.mode)} />}
        />

        <Sidebar sideWidth="290px" contentMin="60%" gap={32}>
          <Exercise
            verb={currentVerb}
            number={verbsSeen}
            history={history}
            value={inputValue}
            onChange={handleInputChange}
            onSubmit={handleCheck}
            onSkip={handleSkip}
            skipAvailableAt={race.skipAvailableAt}
          />

          <Stack gap={26}>
            <Bulletin leaderboard={leaderboard} playerName={playerName} />
            <Tallies correct={verbsCorrect} incorrect={verbsIncorrect} seen={verbsSeen} />
          </Stack>
        </Sidebar>

        <Ruler elapsed={elapsed} total={totalDuration} />
      </Stack>
    </Page>
  );
};

export default ConjugationRaceGame;
