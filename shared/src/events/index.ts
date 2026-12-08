import { GameRequests, GameServerEvents } from "./game";
import { ConjugationRaceRequests, ConjugationRaceServerEvents } from "./conjugation_race";

/** Every request a client can send: what it sends (`undefined` for nothing), and what the server replies. */
export interface Requests extends GameRequests, ConjugationRaceRequests {}

/** Every event the server sends to clients, with the arguments it carries. */
export interface ServerEvents extends GameServerEvents, ConjugationRaceServerEvents {}

/** The name of a request the client can send, e.g. 'game:joinGame'. */
export type RequestName = keyof Requests;

/** What the client sends with a request. */
export type RequestPayload<K extends RequestName> = Requests[K]['payload'];

/** What the server replies to a request with. */
export type RequestReply<K extends RequestName> = Requests[K]['reply'];

/** The arguments a caller passes to send a request: the payload, or nothing. */
export type RequestArgs<K extends RequestName> =
  RequestPayload<K> extends undefined ? [] : [payload: RequestPayload<K>];

/** The name of an event the server sends, e.g. 'game:stateChange'. */
export type ServerEventName = keyof ServerEvents;
