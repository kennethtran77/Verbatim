import type { RequestArgs, RequestName, RequestReply, ServerEventName, ServerEvents } from '@verbatim/shared/events';
import type { ConnectionState } from './request_client';

/**
 * Any event the server sends, as a union with one member per event, such as
 * `{ name: 'game:stateChange', args: [GameState] }`. Checking `name` narrows `args` to that event's.
 */
export type ServerEvent = {
  [K in ServerEventName]: { name: K; args: ServerEvents[K] };
}[ServerEventName];

/** Transport operations used by the client; delivery and replay policy live above this port. */
export interface EventTransport {
  isReady(): boolean;
  onConnectionChange(listener: (state: ConnectionState) => void): () => void;
  onEvent(listener: (event: ServerEvent) => void): () => void;
  /** Sends a request; `onReply` is called with the server's reply when it arrives. */
  send<K extends RequestName>(eventName: K, args: RequestArgs<K>, onReply: (reply: RequestReply<K>) => void): void;
}
