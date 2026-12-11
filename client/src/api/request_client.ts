import type { RequestArgs, RequestName, RequestReply } from "@verbatim/shared/events";
import type { EventTransport, ServerEvent } from "./event_transport";
import { createPendingRequests } from "./pending_requests";

export type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'unavailable';

export interface EventSubscription<R> {
  response: R;
  /** Stops event delivery. Delivery also stops by itself when the connection drops. */
  unsubscribe: () => void;
}

/** Sends requests to the server and awaits their replies; can also deliver the events that follow one. */
export interface RequestClient {
  onConnectionChange(listener: (state: ConnectionState) => void): () => void;
  /** Sends a request and resolves with its reply, or a failure if the connection drops or it times out. */
  send<K extends RequestName>(eventName: K, ...args: RequestArgs<K>): Promise<RequestReply<K>>;
  /**
   * Sends a request and, if it succeeds, delivers every server event that follows its reply.
   * Delivery starts synchronously with the reply, so no event can fall between a snapshot
   * and the subscriber that applies updates to it.
   */
  sendAndListen<K extends RequestName>(
    eventName: K,
    args: RequestArgs<K>,
    onEvent: (event: ServerEvent) => void,
  ): Promise<EventSubscription<RequestReply<K>>>;
}

/** Builds the request client over a transport, with a timeout on every request. */
export const createRequestClient = (transport: EventTransport, timeoutMs = 5000): RequestClient => {
  const requests = createPendingRequests(timeoutMs);
  const subscriptions = new Set<() => void>();

  transport.onConnectionChange(state => {
    if (state !== 'connected') {
      // Updates after a dropped connection no longer follow the snapshot they were meant for.
      [...subscriptions].forEach(unsubscribe => unsubscribe());
      requests.cancelAll();
    }
  });

  const sendRequest = <K extends RequestName>(
    eventName: K,
    args: RequestArgs<K>,
    onResponse?: (response: RequestReply<K>) => void,
  ) => {
    type R = RequestReply<K>;
    const failure = {
      success: false,
      message: 'Connection interrupted. Please reconnect and try again.',
    } as R;

    // Offline actions must not be queued for a later connection.
    if (!transport.isReady()) return Promise.resolve(failure);

    return requests.run<R>(
      onReply => transport.send(eventName, args, onReply),
      failure,
      onResponse,
    );
  };

  return {
    onConnectionChange: transport.onConnectionChange,
    send: (eventName, ...args) => sendRequest(eventName, args),
    async sendAndListen(eventName, args, onEvent) {
      let unsubscribe = () => {};
      const response = await sendRequest(eventName, args, reply => {
        // Runs inside the reply callback, before any later packet is dispatched.
        if (!(reply as { success?: boolean }).success) return;
        const stop = transport.onEvent(onEvent);
        unsubscribe = () => {
          stop();
          subscriptions.delete(unsubscribe);
        };
        subscriptions.add(unsubscribe);
      });
      return { response, unsubscribe: () => unsubscribe() };
    },
  };
};
