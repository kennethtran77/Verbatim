import { ServerEventName, ServerEvents } from "@verbatim/shared/events";

/** Sends server events to players. */
export interface EventEmitterService {
  /** Sends an event to each of the given players, wherever they are connected. */
  emit<K extends ServerEventName>(eventName: K, playerIds: string[], ...args: ServerEvents[K]): void;
}
