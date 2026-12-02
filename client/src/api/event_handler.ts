import type {
    ClientToServerEvents,
    EmitParams,
    EmitResponse,
    ServerToClientEvents,
} from "@verbatim/shared/events";

export type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'unavailable';

export interface EventHandler {
    onConnectionChange(listener: (state: ConnectionState) => void): () => void;
    /** Sends a request and resolves with its response or a connection failure. */
    emit<K extends keyof ClientToServerEvents>(
        eventName: K,
        ...args: EmitParams<ClientToServerEvents[K]>
    ): Promise<EmitResponse<ClientToServerEvents[K]>>;
    /** Attaches a listener for a server-emitted event */
    listen<K extends keyof ServerToClientEvents>(
        eventName: K,
        listener: ServerToClientEvents[K]
    ): void;
    /** Removes all listeners for a server-emitted event */
    unlisten<K extends keyof ServerToClientEvents>(eventName: K): void;
}
