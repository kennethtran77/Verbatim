import { Namespace } from "socket.io";
import { SocketIORequests, SocketIOServerEvents } from "@verbatim/shared/socket_io";
import { EventEmitterService } from "../../ports/event_emitter";

/**
 * Bridge for Socket.IO's broadcast emit: its argument types are rebuilt from SocketIOServerEvents in
 * a form TypeScript cannot match back to an event chosen by a type parameter. The port's own
 * signature has already checked the arguments against the event.
 */
interface Broadcast {
  emit(eventName: string, ...args: unknown[]): void;
}

/**
 * Sends to players through Socket.IO rooms: every connection joins a room named after its player
 * when it connects (see connection.ts), so a player's room reaches whichever tab they are on.
 */
export const createSocketIOEventEmitter = (
  io: Namespace<SocketIORequests, SocketIOServerEvents>
): EventEmitterService => ({
  emit(eventName, playerIds, ...args) {
    // Socket.IO treats "no rooms" as "everyone", so sending to nobody must send nothing.
    if (!playerIds.length) return;
    (io.to(playerIds) as Broadcast).emit(eventName, ...args);
  },
});
