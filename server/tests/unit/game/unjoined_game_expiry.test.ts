import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLiveGameService, UNJOINED_GAME_TTL_MS } from '../../../src/features/game/services/live_game_service';
import { createInMemoryLiveGameRepository } from '../../../src/features/game/adapters/memory';
import { createTestLogger, noGameMode } from '../../helpers/game_context';

const setup = () => {
  const repository = createInMemoryLiveGameRepository();
  const service = createLiveGameService(repository, { 'test-mode': noGameMode }, { emit: vi.fn() }, createTestLogger());
  const create = () => service.createGame({ mode: 'test-mode', duration: { minutes: 1, seconds: 0 }, tenses: [], maxPlayers: 4 });
  return { repository, service, create };
};

describe('unjoined game expiry', () => {
  afterEach(() => vi.useRealTimers());

  it('discards a game nobody joins, but only after the full wait', () => {
    vi.useFakeTimers();
    const { repository, create } = setup();
    const game = create();
    vi.advanceTimersByTime(UNJOINED_GAME_TTL_MS - 1);
    expect(repository.getGame(game.code)).toBe(game);
    vi.advanceTimersByTime(1);
    expect(repository.getGame(game.code)).toBeUndefined();
  });

  it('keeps a game that has a player', () => {
    vi.useFakeTimers();
    const { repository, service, create } = setup();
    const game = create();
    service.createPlayer('player-1', game, 'Kiwi');
    vi.advanceTimersByTime(UNJOINED_GAME_TTL_MS);
    expect(repository.getGame(game.code)).toBe(game);
  });
});
