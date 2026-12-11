import { Game } from "../models/game";
import { Player } from "../models/player";
import { LiveGameRepository } from "../ports/live_repository";

/** Keeps live games and players in this process's memory, so they are lost if it restarts. */
export const createInMemoryLiveGameRepository = (): LiveGameRepository => {
  const games = new Map<string, Game>();
  const players = new Map<string, Player>();

  return {
    addPlayer: (player) => { players.set(player.id, player); },
    removePlayer: (playerId) => players.delete(playerId),
    addGame: (game) => { games.set(game.code, game); },
    removeGame: (gameCode) => games.delete(gameCode),
    getPlayer: (playerId) => players.get(playerId),
    getGame: (gameCode) => games.get(gameCode),
  };
};
