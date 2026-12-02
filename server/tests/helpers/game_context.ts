import { vi } from 'vitest';
import { createGameContext } from '../../src/features/game';
import createMemLiveGameRepository from '../../src/features/game/services/live_repository';
import { createConjugationRaceMode } from '../../src/features/conjugation-race/models/conjugation_race';
import createVerbService from '../../src/features/conjugation-race/services/verb_service';
import { ConjugationRaceRepository } from '../../src/features/conjugation-race/ports/repository';
import { GameModeFactory } from '../../src/features/game/models/game_mode';
import { EventEmitterService } from '../../src/ports/event_emitter';

/** A game context with Conjugation Race registered and an in-memory store; saves go to the returned mock. */
export const createTestGameContext = (eventEmitter: EventEmitterService = { emit: vi.fn() }) => {
    const repository = {
        saveGameData: vi.fn<ConjugationRaceRepository['saveGameData']>().mockResolvedValue(undefined),
        getGameHistory: vi.fn(),
        getPlayerVerbResponses: vi.fn(),
    };
    const context = createGameContext('prod', eventEmitter, createMemLiveGameRepository(), {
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
