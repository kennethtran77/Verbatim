import { GameFactory } from "./game_factory";
import { LiveGameRepository } from "./live_repository";
import Response from "@verbatim/shared/response";
import { Tense } from "../models/tenses";
import { Game, Duration } from "../models/game";
import { Player } from "../models/player";
import { Logger } from "../../../ports/logger";

/** Coordinates the lifecycle of live games and players (creation, conversion, removal, timers). */
export interface LiveGameService {
  /** Removes a player from the game (entity) and the live repository. Returns whether they were there. */
  removePlayer: (playerId: string) => boolean;
  /** Removes a game from the live repository, cascading player removal and notifying clients. */
  removeGame: (gameCode: string) => boolean;
  /**
   * Takes a player out of their game and applies what that means for the game: a countdown without
   * enough players stops, a lobby whose last unready player left starts, a round without an opponent
   * ends, and an empty game is removed. Does nothing if the player is not in a game.
   */
  leave: (playerId: string) => void;
  /** Creates a game, registers it in the live repository, and returns it. */
  createGame: (mode: string, duration: Duration, tenses: Tense[], maxPlayers: number) => Response<Game>;
  /** Creates a player, registers it in the live repository, and adds them to the game. */
  createPlayer: (playerId: string, game: Game, username: string) => Player;
  /** Begins the pre-start countdown; does nothing unless the game is waiting. */
  startGameCountdown: (game: Game) => void;
  /** Begins the countdown once every player (at least two) is ready; does nothing otherwise. */
  startCountdownIfAllReady: (game: Game) => void;
  /** Cancels the pre-start countdown; does nothing unless the game is starting. */
  stopGameCountdown: (game: Game) => void;
  /** Ends an active round and saves it; does nothing unless the game is active. */
  endGame: (game: Game) => void;
}

/** How long a created game may wait for its first player before it is discarded. */
export const UNJOINED_GAME_TTL_MS = 10 * 60_000;
export const COUNTDOWN_SECONDS = 5;

const createLiveGameService = (
  liveRepository: LiveGameRepository,
  gameFactory: GameFactory,
  logger: Logger,
  unjoinedGameTtlMs = UNJOINED_GAME_TTL_MS,
): LiveGameService => {
  /** At most one running timer per game: the countdown or the round clock. */
  const timers = new Map<Game, ReturnType<typeof setInterval>>();

  const stopTimer = (game: Game) => {
    clearInterval(timers.get(game));
    timers.delete(game);
  };

  /** Ticks the game counter down once per second, then calls onDone. */
  const runTimer = (game: Game, onDone: () => void) => {
    stopTimer(game);
    timers.set(game, setInterval(() => {
      if (game.counter <= 1) {
        stopTimer(game);
        onDone();
        return;
      }
      game.setCounter(game.counter - 1);
    }, 1000));
  };

  const service: LiveGameService = {
    removePlayer(playerId) {
      const player = liveRepository.getPlayer(playerId);
      if (!player) return false;

      liveRepository.getGame(player.gameCode)?.removePlayer(playerId);
      return liveRepository.removePlayer(playerId);
    },

    removeGame(gameCode) {
      const game = liveRepository.getGame(gameCode);
      if (!game) return false;

      stopTimer(game);
      // Tell the players first: events reach only the players still in the game.
      game.notifyDestroyed();

      game.players.forEach(player => {
        liveRepository.removePlayer(player.id);
      });
      game.players.clear();

      return liveRepository.removeGame(gameCode);
    },

    createGame(mode, duration, tenses, maxPlayers) {
      const createGameRes = gameFactory(mode, duration, tenses, maxPlayers);
      const game = createGameRes.data;
      if (game) {
        liveRepository.addGame(game);
        // Games that empty out are removed on quit; this covers games nobody ever joins.
        setTimeout(() => {
          if (game.players.size === 0 && liveRepository.getGame(game.code) === game) {
            service.removeGame(game.code);
          }
        }, unjoinedGameTtlMs).unref?.();
      }
      return createGameRes;
    },

    leave(playerId) {
      const player = liveRepository.getPlayer(playerId);
      const game = player && liveRepository.getGame(player.gameCode);
      if (!player || !game) return;

      service.removePlayer(playerId);
      logger.info(`player ${player.username}, ${player.id} left game ${game.code}`);

      if (game.state === 'starting' && game.players.size < 2) {
        // Not enough players left to start
        service.stopGameCountdown(game);
      } else if (game.state === 'waiting') {
        // The player who left may have been the only one not ready
        service.startCountdownIfAllReady(game);
      } else if (game.state === 'active' && game.players.size < 2) {
        // A race needs an opponent; end and save the round before any cleanup
        service.endGame(game);
      }

      if (!game.players.size) {
        service.removeGame(game.code);
        logger.info(`destroying game ${game.code}`);
      }
    },

    createPlayer(playerId, game, username) {
      const player = new Player(playerId, game.code, username);
      liveRepository.addPlayer(player);
      game.addPlayer(player);
      return player;
    },

    startGameCountdown(game) {
      if (!game.beginCountdown(COUNTDOWN_SECONDS)) return;
      logger.info(`Game ${game.code} starting`);

      runTimer(game, () => {
        if (game.start()) {
          runTimer(game, () => service.endGame(game));
        }
      });
    },

    startCountdownIfAllReady(game) {
      if (game.allPlayersReady()) service.startGameCountdown(game);
    },

    stopGameCountdown(game) {
      if (!game.cancelCountdown(COUNTDOWN_SECONDS)) return;
      stopTimer(game);
      logger.info(`Game ${game.code} countdown cancelled`);
    },

    endGame(game) {
      if (!game.finish()) return;
      stopTimer(game);
      logger.info(`Game ${game.code} ended`);
      // A rejected save must not crash the process; it loses only this game's history.
      Promise.resolve()
        .then(() => game.modeLogic.save())
        .catch(err => logger.error(`Failed to save game ${game.code}:`, err));
    },
  };

  return service;
};

export default createLiveGameService;
