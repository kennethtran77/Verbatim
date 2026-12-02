import { Socket } from 'socket.io';
import { ClientToServerEvents, ServerToClientEvents } from '@verbatim/shared/events';
import { createGameEvents, GameContext } from '../../features/game';
import { createConjugationRaceEvents } from '../../features/conjugation-race';
import createGameEventBinder from '../../features/game/controllers/socket';
import { createConjugationRaceEventBinder } from '../../features/conjugation-race/controllers/socket';
import { createPlayerSessionService } from '../../features/game/services/player_session_service';
import { createSocketIOEventListener } from './event_listener';

export const createSocketIOConnectionHandler = (
    gameContext: GameContext,
    playerSessions: ReturnType<typeof createPlayerSessionService>,
) => (socket: Socket<ClientToServerEvents, ServerToClientEvents>) => {
    const session = playerSessions.connect(socket.handshake.auth?.resumeToken, socket.id);
    // Replace the previous transport even if it has not reached heartbeat expiry yet.
    if (session.previousConnectionId && session.previousConnectionId !== socket.id) {
        socket.nsp.sockets.get(session.previousConnectionId)?.disconnect(true);
    }
    // Domain entities address private events to the stable player ID.
    socket.join(session.playerId);
    gameContext.logger.info(`Player ${session.playerId} connected`);

    const eventListener = createSocketIOEventListener(socket, session.playerId, gameContext.logger);
    const gameEvents = createGameEvents(eventListener, gameContext);
    eventListener.onDisconnect(() => {
        playerSessions.disconnect(session.token, socket.id, gameEvents.handleQuitGameEvent);
    });
    createGameEventBinder(gameContext, gameEvents)(eventListener);
    createConjugationRaceEventBinder(createConjugationRaceEvents(gameContext))(eventListener);
    socket.emit('session:ready', { resumeToken: session.token });
};
