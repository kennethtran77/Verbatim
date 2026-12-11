import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGameContext, createGameHandlers } from '../../../src/features/game';
import { createInMemoryLiveGameRepository } from '../../../src/features/game/adapters/memory';
import { GameModeFactory } from '../../../src/features/game/models/game_mode';
import { createTestLogger, send } from '../../helpers/game_context';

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
    const context = createGameContext(createTestLogger(), { emit: vi.fn() }, createInMemoryLiveGameRepository(), { 'test-mode': createTestMode });
    const handlers = createGameHandlers(context);

    const code = send(handlers, 'game:createGame', 'a', { mode: 'test-mode', duration: { minutes: 0, seconds: 30 }, tenses: ['PRESENT'], maxPlayers: 2 }).data!;
    const game = context.liveRepository.getGame(code)!;
    ['a', 'bb'].forEach(id => send(handlers, 'game:joinGame', id, { gameCode: code }));
    ['a', 'bb'].forEach(id => send(handlers, 'game:setReady', id));
    vi.advanceTimersByTime(5000);

    expect(start).toHaveBeenCalledExactlyOnceWith([...game.players]);
    expect(game.getConnectionData('bb').counter).toBe(2);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(game.state).toBe('ending');
    expect(save).toHaveBeenCalledOnce();
  });

  it('rejects a mode that is not registered', () => {
    const context = createGameContext(createTestLogger(), { emit: vi.fn() }, createInMemoryLiveGameRepository(), {});
    const res = send(createGameHandlers(context), 'game:createGame', 'a', { mode: 'conjugation-race', duration: { minutes: 1, seconds: 0 }, tenses: ['PRESENT'], maxPlayers: 2 });
    expect(res).toMatchObject({ success: false, message: 'Invalid gamemode.' });
  });
});
