import { RequestArgs, RequestName, RequestReply, ServerEventName, ServerEvents } from "../events";

/*
 * The shared request and event lists in the form Socket.IO's typed sockets expect: each entry as
 * the listener that receives it. Only Socket.IO adapters should need these.
 */

/**
 * Each request as the listener the server receives: the payload (if any), then the callback
 * Socket.IO calls its "acknowledgement", through which the server sends its reply.
 */
export type SocketIORequests = {
  [K in RequestName]: (...args: [...RequestArgs<K>, ack: (reply: RequestReply<K>) => void]) => void;
};

/** Each server event as the listener the client receives. */
export type SocketIOServerEvents = {
  [K in ServerEventName]: (...args: ServerEvents[K]) => void;
};
