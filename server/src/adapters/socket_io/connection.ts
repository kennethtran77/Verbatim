import { Socket } from 'socket.io';
import { SocketIORequests, SocketIOServerEvents } from '@verbatim/shared/socket_io';
import { PlayerSessionService } from '../../features/game/services/player_session_service';
import { Handlers } from '../../ports/handlers';
import { Logger } from '../../ports/logger';
import { bindHandlers } from './bind_handlers';

/**
 * Builds the per-socket setup. Handlers are built once by the caller; only binding happens per socket.
 * `leave` applies a player's departure once their reconnect grace period runs out.
 */
export const createSocketIOConnectionHandler = (
  handlers: Handlers,
  playerSessions: PlayerSessionService,
  leave: (playerId: string) => void,
  logger: Logger,
) => (socket: Socket<SocketIORequests, SocketIOServerEvents>) => {
  const session = playerSessions.connect(socket.handshake.auth?.resumeToken, socket.id);
  // Replace the previous transport even if it has not reached heartbeat expiry yet.
  if (session.previousConnectionId && session.previousConnectionId !== socket.id) {
    socket.nsp.sockets.get(session.previousConnectionId)?.disconnect(true);
  }
  // Every server event is addressed to player IDs, so from here on this connection receives
  // everything sent to this player, including the events of a game they are resuming.
  socket.join(session.playerId);
  logger.info(`Player ${session.playerId} connected`);

  bindHandlers(socket, session.playerId, handlers, logger);
  socket.on('disconnect', () => {
    playerSessions.disconnect(session.token, socket.id, leave);
  });
  socket.emit('session:ready', { resumeToken: session.token });
};
