import { afterEach, describe, expect, it, vi } from 'vitest';
import createLiveGameService, { UNJOINED_GAME_TTL_MS } from '../../../src/features/game/services/live_game_service';
import createMemLiveGameRepository from '../../../src/features/game/services/live_repository';
import { Game } from '../../../src/features/game/models/game';
import { LobbyPlayer } from '../../../src/features/game/models/player';

const setup = () => {
    const repository = createMemLiveGameRepository();
    let next = 0;
    const service = createLiveGameService(
        repository,
        (mode, duration, tenses, maxPlayers) => ({
            success: true, message: '', data: new Game({ emit: vi.fn() }, `GAME${next++}`, { mode, duration, tenses, maxPlayers }),
        }),
        (id, gameCode, username) => ({ success: true, message: '', data: new LobbyPlayer(id, gameCode, username) }),
        vi.fn().mockResolvedValue(undefined),
        { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
    );
    const create = () => service.createGame('conjugation-race', { minutes: 1, seconds: 0 }, [], 4).data!;
    return { repository, service, create };
};

describe('unjoined game expiry', () => {
    afterEach(() => vi.useRealTimers());

    it('discards a game nobody joins, but only after the full wait', () => {
        vi.useFakeTimers();
        const { repository, create } = setup();
        const game = create();
        vi.advanceTimersByTime(UNJOINED_GAME_TTL_MS - 1);
        expect(repository.getGame(game.code).data).toBe(game);
        vi.advanceTimersByTime(1);
        expect(repository.getGame(game.code).data).toBeUndefined();
    });

    it('keeps a game that has a player', () => {
        vi.useFakeTimers();
        const { repository, service, create } = setup();
        const game = create();
        service.createPlayer('player-1', game, 'Kiwi', 'lobby');
        vi.advanceTimersByTime(UNJOINED_GAME_TTL_MS);
        expect(repository.getGame(game.code).data).toBe(game);
    });
});
