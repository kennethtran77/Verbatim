import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGameContext, createGameEvents } from '../../../src/features/game';
import createMemLiveGameRepository from '../../../src/features/game/services/live_repository';
import { GameModeFactory } from '../../../src/features/game/models/game_mode';
import { EventListenerService } from '../../../src/ports/event_listener';

const listener: EventListenerService = { listen: vi.fn(), onDisconnect: vi.fn(), subscribe: vi.fn(), unsubscribe: vi.fn() };

describe('registered gamemodes', () => {
    afterEach(() => vi.useRealTimers());

    it('runs a mode the game feature knows nothing about', async () => {
        vi.useFakeTimers();
        const start = vi.fn();
        const save = vi.fn().mockResolvedValue(undefined);
        const createTestMode: GameModeFactory = () => ({
            start,
            snapshot: playerId => ({ counter: playerId.length }),
            save,
        });
        const context = createGameContext('prod', { emit: vi.fn() }, createMemLiveGameRepository(), { 'test-mode': createTestMode });
        const events = createGameEvents(listener, context);

        const code = events.handleCreateGameEvent('test-mode', { minutes: 0, seconds: 30 }, ['PRESENT'], 2).data!;
        const game = context.liveRepository.getGame(code).data!;
        ['a', 'bb'].forEach(id => events.handleJoinGameEvent(id, code));
        ['a', 'bb'].forEach(id => events.handleSetReadyEvent(id));
        vi.advanceTimersByTime(5000);

        expect(start).toHaveBeenCalledExactlyOnceWith([...game.players]);
        expect(game.getConnectionData('bb').counter).toBe(2);
        await vi.advanceTimersByTimeAsync(30_000);
        expect(game.state).toBe('ending');
        expect(save).toHaveBeenCalledOnce();
    });

    it('rejects a mode that is not registered', () => {
        const context = createGameContext('prod', { emit: vi.fn() }, createMemLiveGameRepository(), {});
        const res = createGameEvents(listener, context).handleCreateGameEvent('conjugation-race', { minutes: 1, seconds: 0 }, ['PRESENT'], 2);
        expect(res).toMatchObject({ success: false, message: 'Invalid gamemode.' });
    });
});
