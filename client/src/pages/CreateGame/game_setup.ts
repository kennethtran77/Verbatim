import { Duration } from '@verbatim/shared/game';
import { TenseValue } from '@verbatim/shared/tenses';

/** The settings a mode's setup hands back when the player creates the game. */
export type GameSetupSettings = {
  duration: Duration;
  maxPlayers: number;
  tenses: TenseValue[];
};

/**
 * Props for a mode's create page body. The shell (CreateGame) owns the route, the top bar and
 * the request; the mode owns everything below the top bar, in its own theme.
 */
export type GameSetup = {
  name: string;
  description: string;
  onCreate: (settings: GameSetupSettings) => void;
};
