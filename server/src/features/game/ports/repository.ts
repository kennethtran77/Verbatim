import { Duration } from "@verbatim/shared/game";

/** A finished game's record, as read back from history. */
export interface GameData {
  code: string;
  mode: string;
  tenses: string[];
  duration: Duration;
  maxPlayers: number;
  startTime: Date;
  endTime: Date;
}

/** Reads finished games from history. Games are saved by their mode's repository. */
export interface GameRepository {
  getGameData: (gameCode: string) => Promise<GameData | null>;
}
