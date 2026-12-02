import type {
    ClientToServerEvents,
    EmitParams,
    EmitResponse,
} from "@verbatim/shared/events";
import type { ServerEvent } from "./event_transport";

export type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'unavailable';

export interface EventSubscription<R> {
    response: R;
    /** Stops event delivery. Delivery also stops by itself when the connection drops. */
    unsubscribe: () => void;
}

export interface EventHandler {
    onConnectionChange(listener: (state: ConnectionState) => void): () => void;
    /** Sends a request and resolves with its response or a connection failure. */
    emit<K extends keyof ClientToServerEvents>(
        eventName: K,
        ...args: EmitParams<ClientToServerEvents[K]>
    ): Promise<EmitResponse<ClientToServerEvents[K]>>;
    /**
     * Sends a request and, if it succeeds, delivers every server event that follows its reply.
     * Delivery starts synchronously with the reply, so no event can fall between a snapshot
     * and the subscriber that applies updates to it.
     */
    emitAndListen<K extends keyof ClientToServerEvents>(
        eventName: K,
        args: EmitParams<ClientToServerEvents[K]>,
        onEvent: (event: ServerEvent) => void,
    ): Promise<EventSubscription<EmitResponse<ClientToServerEvents[K]>>>;
}
