import { Game } from "../models/game";
import { Player } from "../models/player";

/** Holds live players and games. Lookups return undefined when nothing matches. */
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

/** Returns a repository of live games that uses memory and the Map data structure. */
const createMemLiveGameRepository = (): LiveGameRepository => {
  /** A map of active games */
  const games: Map<string, Game> = new Map();
  /** A map of player ids to player objects */
  const players: Map<string, Player> = new Map();

  return {
    addPlayer: (player) => { players.set(player.id, player); },
    removePlayer: (playerId) => players.delete(playerId),
    addGame: (game) => { games.set(game.code, game); },
    removeGame: (gameCode) => games.delete(gameCode),
    getPlayer: (playerId) => players.get(playerId),
    getGame: (gameCode) => games.get(gameCode),
  };
};

export default createMemLiveGameRepository;
