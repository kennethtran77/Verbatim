import { ChangeEvent, useCallback, useState } from "react";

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
import { ConjugationRaceView } from "../../../api/game_store";
import { GameSettings, GameState } from "@verbatim/shared/game";
import { getGameModeName } from "../../../models/gamemodes";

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

  const handleSubmit = (value: string) => {
    void onSubmitAnswer(value);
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
            onSubmit={() => handleSubmit(inputValue)}
            onSkip={() => handleSubmit('')}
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
