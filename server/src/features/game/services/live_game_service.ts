import { GameSettings } from "@verbatim/shared/game";
import { LiveGameRepository } from "../ports/live_repository";
import { Game } from "../models/game";
import { GameModes } from "../models/game_mode";
import { Player } from "../models/player";
import { randomGameCode } from "./code_generator";
import { EventEmitterService } from "../../../ports/event_emitter";
import { Logger } from "../../../ports/logger";

/**
 * Runs live games: creates them and their players, drives the countdown and round timers, and
 * applies what a player leaving means for their game.
 */
export interface LiveGameService {
  /** Creates a game with a free code and registers it. The mode must be registered. */
  createGame: (settings: GameSettings) => Game;
  /** Creates a player, registers them, and adds them to the game. */
  createPlayer: (playerId: string, game: Game, username: string) => Player;
  /** Starts the countdown once every player (at least two) is ready; does nothing otherwise. */
  startCountdownIfAllReady: (game: Game) => void;
  /**
   * Takes a player out of their game and applies what that means for the game: a countdown without
   * enough players stops, a lobby whose last unready player left starts, a round without an opponent
   * ends, and an empty game is removed. Does nothing if the player is not in a game.
   */
  leave: (playerId: string) => void;
}

/** How long a created game may wait for its first player before it is discarded. */
export const UNJOINED_GAME_TTL_MS = 10 * 60_000;
export const COUNTDOWN_SECONDS = 5;

export const createLiveGameService = (
  liveRepository: LiveGameRepository,
  gameModes: GameModes,
  eventEmitter: EventEmitterService,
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

  const freeGameCode = () => {
    let code = randomGameCode();
    while (liveRepository.getGame(code)) code = randomGameCode();
    return code;
  };

  /** Removes a player from their game and from the live players. */
  const removePlayer = (player: Player, game: Game) => {
    game.removePlayer(player.id);
    liveRepository.removePlayer(player.id);
  };

  /** Removes a game and its players, stopping its timer. */
  const removeGame = (game: Game) => {
    stopTimer(game);
    // Tell the players first: events reach only the players still in the game.
    game.notifyDestroyed();
    game.players.forEach(player => liveRepository.removePlayer(player.id));
    game.players.clear();
    liveRepository.removeGame(game.code);
  };

  /** Begins the pre-start countdown, then the round; does nothing unless the game is waiting. */
  const startCountdown = (game: Game) => {
    if (!game.beginCountdown(COUNTDOWN_SECONDS)) return;
    logger.info(`Game ${game.code} starting`);
    runTimer(game, () => {
      if (game.start()) runTimer(game, () => endGame(game));
    });
  };

  /** Cancels the pre-start countdown; does nothing unless the game is starting. */
  const stopCountdown = (game: Game) => {
    if (!game.cancelCountdown(COUNTDOWN_SECONDS)) return;
    stopTimer(game);
    logger.info(`Game ${game.code} countdown cancelled`);
  };

  /** Ends an active round and saves it; does nothing unless the game is active. */
  const endGame = (game: Game) => {
    if (!game.finish()) return;
    stopTimer(game);
    logger.info(`Game ${game.code} ended`);
    // A rejected save must not crash the process; it loses only this game's history.
    Promise.resolve()
      .then(() => game.modeLogic.save())
      .catch(err => logger.error(`Failed to save game ${game.code}:`, err));
  };

  return {
    createGame(settings) {
      const createModeLogic = gameModes[settings.mode];
      if (!createModeLogic) throw new Error(`Game mode ${settings.mode} is not registered.`);

      const game = new Game(eventEmitter, freeGameCode(), settings, createModeLogic);
      liveRepository.addGame(game);
      // Games that empty out are removed when the last player leaves; this covers games nobody joins.
      setTimeout(() => {
        if (game.players.size === 0 && liveRepository.getGame(game.code) === game) removeGame(game);
      }, unjoinedGameTtlMs).unref?.();
      return game;
    },

    createPlayer(playerId, game, username) {
      const player = new Player(playerId, game.code, username);
      liveRepository.addPlayer(player);
      game.addPlayer(player);
      return player;
    },

    startCountdownIfAllReady(game) {
      if (game.allPlayersReady()) startCountdown(game);
    },

    leave(playerId) {
      const player = liveRepository.getPlayer(playerId);
      const game = player && liveRepository.getGame(player.gameCode);
      if (!player || !game) return;

      removePlayer(player, game);
      logger.info(`player ${player.username}, ${player.id} left game ${game.code}`);

      if (game.state === 'starting' && game.players.size < 2) {
        // Not enough players left to start
        stopCountdown(game);
      } else if (game.state === 'waiting' && game.allPlayersReady()) {
        // The player who left may have been the only one not ready
        startCountdown(game);
      } else if (game.state === 'active' && game.players.size < 2) {
        // A race needs an opponent; end and save the round before any cleanup
        endGame(game);
      }

      if (!game.players.size) {
        removeGame(game);
        logger.info(`destroying game ${game.code}`);
      }
    },
  };
};
