import { Socket } from "socket.io";
import Response from "@verbatim/shared/response";
import { Handlers } from "../../ports/handlers";
import { Logger } from "../../ports/logger";

/** The parts of a handler the binder uses, with the per-event key types erased. */
interface AnyHandler {
  validate?: (payload: unknown) => boolean;
  handle: (playerId: string, payload: unknown) => Response<unknown>;
}

const INVALID_REQUEST: Response = { success: false, message: 'Invalid request.' };
const FAILED_REQUEST: Response = { success: false, message: 'Something went wrong. Please try again.' };

/** Checks the payload and runs the handler; a throwing handler is logged and answered, never rethrown. */
const run = (event: string, handler: AnyHandler, playerId: string, payload: unknown, logger: Logger): Response<unknown> => {
  if (handler.validate && !handler.validate(payload)) return INVALID_REQUEST;
  try {
    return handler.handle(playerId, handler.validate ? payload : undefined);
  } catch (err) {
    // A failing handler must not take down the process and every live game with it.
    logger.error(`Error handling ${event} from player ${playerId}:`, err);
    return FAILED_REQUEST;
  }
};

/** Answers every event in the handler tables on this socket, as the given player. */
export const bindHandlers = (socket: Socket, playerId: string, handlers: Handlers, logger: Logger) => {
  // Looping over the mapped type loses each entry's key; handlers were type-checked against it where written.
  for (const [event, handler] of Object.entries(handlers) as [string, AnyHandler][]) {
    // Client input is untrusted: arguments may be missing, reordered or malformed.
    socket.on(event, (...args: unknown[]) => {
      if (!socket.connected) return;
      const ack = typeof args[args.length - 1] === 'function' ? args.pop() as (res: Response<unknown>) => void : undefined;
      // Run even without an ack: the action still applies, there is just nobody to answer.
      const response = run(event, handler, playerId, args[0], logger);
      ack?.(response);
    });
  }
};
