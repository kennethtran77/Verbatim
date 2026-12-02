import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGameContext, createGameEvents } from '../../../src/features/game';
import createMemLiveGameRepository from '../../../src/features/game/services/live_repository';
import { Game } from '../../../src/features/game/models/game';
import { EventListenerService } from '../../../src/ports/event_listener';

const listener: EventListenerService = { listen: vi.fn(), onDisconnect: vi.fn(), subscribe: vi.fn(), unsubscribe: vi.fn() };

const setup = (playerCount: number) => {
    const emit = vi.fn();
    const saveGameData = vi.fn().mockResolvedValue(undefined);
    const context = createGameContext('prod', { emit }, {
        liveGameRepository: createMemLiveGameRepository(),
        gameRepository: { saveGameData: vi.fn(), getGameData: vi.fn() },
        conjugationRaceRepository: { saveGameData, getGameHistory: vi.fn(), getPlayerVerbResponses: vi.fn() },
    });
    const events = createGameEvents(listener, context);
    const game: Game = context.liveGameService.createGame(
        'conjugation-race', { minutes: 1, seconds: 0 }, [{ value: 'PRESENT', display: 'Present' }], 4,
    ).data!;
    const players = Array.from({ length: playerCount }, (_, i) => `player-${i}`);
    players.forEach(id => context.liveGameService.createPlayer(id, game, id, 'lobby'));
    const readyAll = () => players.forEach(id => events.handleSetReadyEvent(id));
    const gameStarts = () => emit.mock.calls.filter(([name]) => name === 'game:conjugationRace:gameStart').length;
    return { context, events, game, players, readyAll, saveGameData, gameStarts };
};

describe('game lifecycle', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('ignores a repeated ready request instead of running a second countdown', () => {
        const { events, game, players, readyAll, gameStarts } = setup(2);
        readyAll();
        events.handleSetReadyEvent(players[0]);
        vi.advanceTimersByTime(1000);
        expect(game.counter).toBe(4);
        vi.advanceTimersByTime(4000);
        expect(game.state).toBe('active');
        expect(gameStarts()).toBe(1);
    });

    it('stops the old countdown when it is cancelled and restarted within a second', () => {
        const { context, game, readyAll, gameStarts } = setup(2);
        readyAll();
        vi.advanceTimersByTime(500);
        context.liveGameService.stopGameCountdown(game);
        context.liveGameService.startGameCountdown(game);
        vi.advanceTimersByTime(1000);
        expect(game.counter).toBe(4);
        vi.advanceTimersByTime(4000);
        expect(gameStarts()).toBe(1);
    });

    it('ends and saves the round once when an opponent leaves early', async () => {
        const { events, game, players, readyAll, saveGameData } = setup(2);
        readyAll();
        vi.advanceTimersByTime(5000);
        vi.advanceTimersByTime(10_000);
        events.handleQuitGameEvent(players[1]);
        expect(game.state).toBe('ending');
        const counterAtEnd = game.counter;
        await vi.advanceTimersByTimeAsync(120_000);
        expect(game.counter).toBe(counterAtEnd);
        expect(saveGameData).toHaveBeenCalledExactlyOnceWith(game);
    });

    it('saves the round when the last player leaves, then removes the game', async () => {
        const { context, events, game, players, readyAll, saveGameData } = setup(2);
        readyAll();
        vi.advanceTimersByTime(5000);
        events.handleQuitGameEvent(players[0]);
        events.handleQuitGameEvent(players[1]);
        await vi.advanceTimersByTimeAsync(0);
        expect(saveGameData).toHaveBeenCalledExactlyOnceWith(game);
        expect(context.liveRepository.getGame(game.code).data).toBeUndefined();
    });

    it('starts the countdown when the only unready player leaves', () => {
        const { events, game, players } = setup(3);
        events.handleSetReadyEvent(players[0]);
        events.handleSetReadyEvent(players[1]);
        events.handleQuitGameEvent(players[2]);
        expect(game.state).toBe('starting');
    });

    it('rejects transitions from the wrong state', () => {
        const { game } = setup(2);
        expect(game.finish()).toBe(false);
        expect(game.start([])).toBe(false);
        expect(game.cancelCountdown(5)).toBe(false);
        expect(game.state).toBe('waiting');
    });
});
