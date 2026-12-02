import Response from "@verbatim/shared/response";
import { EventListenerService } from "../../../ports/event_listener";
import { LiveGameService } from "../services/live_game_service";
import { LiveGameRepository } from "../services/live_repository";
import { Logger } from "../../../ports/logger";

export type QuitGameEvent = (playerId: string) => Response;

const createQuitGameEvent = (
    eventHandler: EventListenerService,
    liveGameService: LiveGameService,
    liveRepository: LiveGameRepository,
    logger: Logger,
): QuitGameEvent => {
    return (playerId) => {
        const getPlayerRes = liveRepository.getPlayer(playerId);
        const player = getPlayerRes.data;

        if (!player) {
            return getPlayerRes as Response;
        }

        const getGameRes = liveRepository.getGame(player.gameCode);
        const game = getGameRes.data;

        if (!game) {
            return getGameRes as Response;
        }

        eventHandler.unsubscribe(player.gameCode);
        liveGameService.removePlayer(player.id);

        logger.info(`player ${player.username}, ${player.id} left game ${game.code}`);

        if (game.state === 'starting' && game.players.size < 2) {
            // Not enough players left to start
            liveGameService.stopGameCountdown(game);
        } else if (game.state === 'waiting' && game.allPlayersReady()) {
            // The player who left may have been the only one not ready
            liveGameService.startGameCountdown(game);
        } else if (game.state === 'active' && game.players.size < 2) {
            // A race needs an opponent; end and save the round before any cleanup
            liveGameService.endGame(game);
        }

        if (!game.players.size) {
            liveGameService.removeGame(game.code);
            logger.info(`destroying game ${game.code}`);
        }

        return {
            success: true,
            message: "Player quit game.",
        };
    };
};

export default createQuitGameEvent;
