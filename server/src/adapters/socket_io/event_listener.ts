import { Socket } from "socket.io";
import { EventEmitter } from "events";
import { Ack, ClientPayload, ClientToServerEvents, EmitResponse } from "@verbatim/shared/events";
import { EventListener, EventListenerService } from "../../ports/event_listener";
import { Logger } from "../../ports/logger";

/** Uses the Socket IO implementation for handling bi-directional events */
export const createSocketIOEventListener = (socket: Socket, playerId: string, logger: Logger): EventListenerService => {
    const emitter = socket as EventEmitter;

    return {
        listen<K extends keyof ClientToServerEvents>(eventName: K, eventListener: EventListener<K>): void {
            type R = EmitResponse<ClientToServerEvents[K]>;
            // Client input is untrusted: arguments may be missing, reordered or malformed.
            const listener = (...args: unknown[]) => {
                if (!socket.connected) return;
                const ack = typeof args[args.length - 1] === 'function' ? args.pop() as Ack<R> : undefined;
                const data = args[0] as ClientPayload<ClientToServerEvents[K]>;
                let response: R | void;
                try {
                    response = eventListener(playerId, data) as R | void;
                } catch (err) {
                    // A failing handler must not take down the process and every live game with it.
                    logger.error(`Error handling ${eventName} from player ${playerId}:`, err);
                    response = { success: false, message: 'Something went wrong. Please try again.' } as R;
                }
                if (ack && response !== undefined) ack(response);
            };
            emitter.on(eventName, listener);
        },
        onDisconnect(handler) {
            emitter.on('disconnect', () => handler(playerId));
        },
        subscribe(gameCode: string) {
            socket.join(gameCode);
        },
        unsubscribe(gameCode: string) {
            socket.leave(gameCode);
        },
    };
};
