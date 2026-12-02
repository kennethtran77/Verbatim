import type {
    Ack,
    ClientToServerEvents,
    EmitParams,
    EmitResponse,
    ServerToClientEvents,
} from '@verbatim/shared/events';
import type { ConnectionState } from './event_handler';

/** Preserves the relationship between each incoming event and its arguments. */
export type ServerEvent = {
    [K in keyof ServerToClientEvents]: {
        name: K;
        args: Parameters<ServerToClientEvents[K]>;
    };
}[keyof ServerToClientEvents];

/** Transport operations used by the client; delivery and replay policy live above this port. */
export interface EventTransport {
    isReady(): boolean;
    onConnectionChange(listener: (state: ConnectionState) => void): () => void;
    onEvent(listener: (event: ServerEvent) => void): () => void;
    send<K extends keyof ClientToServerEvents>(
        eventName: K,
        args: EmitParams<ClientToServerEvents[K]>,
        acknowledge: Ack<EmitResponse<ClientToServerEvents[K]>>,
    ): void;
}
