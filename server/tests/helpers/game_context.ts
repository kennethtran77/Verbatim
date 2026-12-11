import { vi } from 'vitest';
import { RequestArgs, RequestName, RequestReply } from '@verbatim/shared/events';
import { createGameContext, createGameHandlers, GameContext } from '../../src/features/game';
import { createRaceHandlers } from '../../src/features/conjugation-race/handlers';
import { combineHandlers, Handlers } from '../../src/ports/handlers';
import { createInMemoryLiveGameRepository } from '../../src/features/game/adapters/memory';
import { createConjugationRaceMode } from '../../src/features/conjugation-race/models/conjugation_race';
import { createVerbService } from '../../src/features/conjugation-race/services/verb_service';
import { ConjugationRaceRepository } from '../../src/features/conjugation-race/ports/repository';
import { GameModeFactory } from '../../src/features/game/models/game_mode';
import { EventEmitterService } from '../../src/ports/event_emitter';

/** A logger that records instead of printing. */
export const createTestLogger = () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() });

/** A game context with Conjugation Race registered and an in-memory store; saves go to the returned mock. */
export const createTestGameContext = (eventEmitter: EventEmitterService = { emit: vi.fn() }) => {
  const repository = {
    saveGameData: vi.fn<ConjugationRaceRepository['saveGameData']>().mockResolvedValue(undefined),
    getGameHistory: vi.fn(),
    getPlayerVerbResponses: vi.fn(),
  };
  const context = createGameContext(createTestLogger(), eventEmitter, createInMemoryLiveGameRepository(), {
    'conjugation-race': createConjugationRaceMode(eventEmitter, createVerbService(), repository),
  });
  return { context, saveGameData: repository.saveGameData };
};

/** A mode with no rules, for tests of the base game. */
export const noGameMode: GameModeFactory = () => ({
  start: () => {},
  snapshot: () => ({}),
  save: () => Promise.resolve(),
});

/** Calls a handler as the given player, as the socket binder would after a payload passes validation. */
export const send = <K extends RequestName>(
  handlers: Handlers, event: K, playerId: string, ...payload: RequestArgs<K>
): RequestReply<K> => {
  const handler = handlers[event] as { handle: (playerId: string, payload: unknown) => RequestReply<K> } | undefined;
  if (!handler) throw new Error(`No handler for ${event}`);
  return handler.handle(playerId, payload[0]);
};

/** Every feature's handlers, combined as the composition root does. */
export const createTestHandlers = (context: GameContext): Handlers =>
  combineHandlers(createGameHandlers(context), createRaceHandlers(context.liveRepository));
