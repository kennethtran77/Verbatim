import { GameFactory } from "./game_factory";
import { LiveGameRepository } from "./live_repository";
import Response from "@verbatim/shared/response";
import { Tense } from "../models/tenses";
import { Game, Duration } from "../models/game";
import { Player } from "../models/player";
import { Logger } from "../../../ports/logger";

/** Coordinates the lifecycle of live games and players (creation, conversion, removal, timers). */
export interface LiveGameService {
    /** Removes a player from the game (entity) and the live repository. */
    removePlayer: (playerId: string) => Response;
    /** Removes a game from the live repository, cascading player removal and notifying clients. */
    removeGame: (gameCode: string) => Response;
    /** Creates a game, registers it in the live repository, and returns it. */
    createGame: (mode: string, duration: Duration, tenses: Tense[], maxPlayers: number) => Response<Game>;
    /** Creates a player, registers it in the live repository, and adds them to the game. */
    createPlayer: (playerId: string, game: Game, username: string) => Player;
    /** Begins the pre-start countdown; does nothing unless the game is waiting. */
    startGameCountdown: (game: Game) => void;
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
            const playerRes = liveRepository.getPlayer(playerId);
            const player = playerRes.data;
            if (!player) return playerRes;

            const game = liveRepository.getGame(player.gameCode).data;
            if (game) {
                game.removePlayer(playerId);
            }
            return liveRepository.removePlayer(playerId);
        },

        removeGame(gameCode) {
            const getGameRes: Response<Game> = liveRepository.getGame(gameCode);
            if (!getGameRes.data) return getGameRes;

            const game = getGameRes.data;
            stopTimer(game);

            game.players.forEach(player => {
                liveRepository.removePlayer(player.id);
            });
            game.players.clear();

            game.notifyDestroyed();
            return liveRepository.removeGame(gameCode);
        },

        createGame(mode, duration, tenses, maxPlayers) {
            const createGameRes = gameFactory(mode, duration, tenses, maxPlayers);
            const game = createGameRes.data;
            if (game) {
                liveRepository.addGame(game);
                // Games that empty out are removed on quit; this covers games nobody ever joins.
                setTimeout(() => {
                    if (game.players.size === 0 && liveRepository.getGame(game.code).data === game) {
                        service.removeGame(game.code);
                    }
                }, unjoinedGameTtlMs).unref?.();
            }
            return createGameRes;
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
