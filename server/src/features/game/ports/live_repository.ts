import { Game } from "../models/game";
import { Player } from "../models/player";

/** Holds the games being played right now and their players. Lookups return undefined when nothing matches. */
export interface LiveGameRepository {
  addPlayer: (player: Player) => void;
  /** Returns whether a player was removed. */
  removePlayer: (playerId: string) => boolean;
  addGame: (game: Game) => void;
  /** Returns whether a game was removed. */
  removeGame: (gameCode: string) => boolean;
  getPlayer: (playerId: string) => Player | undefined;
  getGame: (gameCode: string) => Game | undefined;
}
