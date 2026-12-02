import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGameContext } from '../../../src/features/game';
import createMemLiveGameRepository from '../../../src/features/game/services/live_repository';
import { ConjugationRacePlayer } from '../../../src/features/conjugation-race/models/player';

describe('game snapshots across round transitions', () => {
    afterEach(() => vi.useRealTimers());

    it('retains converted players and can resume an active or completed round after the real countdown', async () => {
        vi.useFakeTimers();
        const saveGameData = vi.fn().mockResolvedValue(undefined);
        const context = createGameContext('prod', { emit: vi.fn() }, {
            liveGameRepository: createMemLiveGameRepository(),
            gameRepository: { saveGameData: vi.fn().mockResolvedValue(undefined), getGameData: vi.fn() },
            conjugationRaceRepository: { saveGameData, getGameHistory: vi.fn(), getPlayerVerbResponses: vi.fn() },
        });
        const game = context.liveGameService.createGame('conjugation-race', { minutes: 0, seconds: 30 }, [{ value: 'PRESENT', display: 'Present' }], 4).data!;
        const first = context.liveGameService.createPlayer('first', game, 'First', 'lobby').data!;
        context.liveGameService.createPlayer('second', game, 'Second', 'lobby');
        context.liveGameService.startGameCountdown(game);
        expect(game.getConnectionData(first.id).state).toBe('starting');
        vi.advanceTimersByTime(5000);
        expect(game.state).toBe('active');
        expect(game.players.size).toBe(2);
        expect([...game.players].every(player => player instanceof ConjugationRacePlayer)).toBe(true);
        expect([...game.players]).toContain(context.liveRepository.getPlayer(first.id).data);
        const active = game.getConnectionData(first.id);
        expect(active.initialPlayers).toHaveLength(2);
        expect(active.conjugationRace).toMatchObject({ verbsSeen: 1, verbsCorrect: 0, verbsIncorrect: 0 });
        expect(active.conjugationRace!.currentVerb).toBeDefined();
        await vi.advanceTimersByTimeAsync(30_000);
        expect(game.getConnectionData(first.id).state).toBe('ending');
        expect(game.getConnectionData(first.id).conjugationRace!.leaderboard).toHaveLength(2);
        expect(saveGameData).toHaveBeenCalledExactlyOnceWith(game);
    });
});
