import { RequestName, RequestPayload, RequestReply } from "@verbatim/shared/events";
import Response from "@verbatim/shared/response";

/** Handles an event that carries no payload; it gets `undefined`, whatever the client sent. */
type HandlerWithoutPayload<K extends RequestName> = {
  handle: (playerId: string, payload: undefined) => RequestReply<K>;
};

/**
 * Handles an event that carries a payload. Client input is untrusted, so `validate` checks it
 * first: a payload that fails is answered with "Invalid request." and `handle` never runs.
 */
type HandlerWithPayload<K extends RequestName> = {
  validate: (payload: unknown) => payload is RequestPayload<K>;
  handle: (playerId: string, payload: RequestPayload<K>) => RequestReply<K>;
};

/** Handles one client event: takes the sending player's ID and the payload, and returns the reply. */
export type Handler<K extends RequestName> =
  RequestPayload<K> extends undefined ? HandlerWithoutPayload<K> : HandlerWithPayload<K>;

/** A feature's handlers, keyed by event name. */
export type Handlers = { [K in RequestName]?: Handler<K> };

export const ok = <T>(message: string, data?: T): Response<T> => ({ success: true, message, data });

export const fail = (message: string): Response<never> => ({ success: false, message });

/** Merges features' handler tables; an event handled twice is a startup error, not a silent override. */
export const combineHandlers = (...tables: Handlers[]): Handlers =>
  tables.reduce<Handlers>((all, table) => {
    for (const event of Object.keys(table)) {
      if (event in all) throw new Error(`Two handlers for ${event}.`);
    }
    return { ...all, ...table };
  }, {});
