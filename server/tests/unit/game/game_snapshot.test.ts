import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConjugationRace } from '../../../src/features/conjugation-race/models/conjugation_race';
import { createTestGameContext } from '../../helpers/game_context';

describe('game snapshots across round transitions', () => {
    afterEach(() => vi.useRealTimers());

    it('keeps the same players and can resume an active or completed round after the real countdown', async () => {
        vi.useFakeTimers();
        const { context, saveGameData } = createTestGameContext();
        const game = context.liveGameService.createGame('conjugation-race', { minutes: 0, seconds: 30 }, [{ value: 'PRESENT', display: 'Present' }], 4).data!;
        const first = context.liveGameService.createPlayer('first', game, 'First');
        const second = context.liveGameService.createPlayer('second', game, 'Second');
        game.markPlayerReady(first.id);
        game.markPlayerReady(second.id);
        context.liveGameService.startGameCountdown(game);
        expect(game.getConnectionData(first.id).state).toBe('starting');
        vi.advanceTimersByTime(5000);
        expect(game.state).toBe('active');
        expect([...game.players]).toEqual([first, second]);
        expect(context.liveRepository.getPlayer(first.id).data).toBe(first);
        const active = game.getConnectionData(first.id);
        expect(active.initialPlayers).toHaveLength(2);
        expect(active.conjugationRace).toMatchObject({ verbsSeen: 1, verbsCorrect: 0, verbsIncorrect: 0 });
        expect(active.conjugationRace!.currentVerb).toBeDefined();
        await vi.advanceTimersByTimeAsync(30_000);
        expect(game.getConnectionData(first.id).state).toBe('ending');
        expect(game.getConnectionData(first.id).conjugationRace!.leaderboard).toHaveLength(2);
        expect(game.modeLogic).toBeInstanceOf(ConjugationRace);
        expect(saveGameData).toHaveBeenCalledExactlyOnceWith(game, game.modeLogic);
    });

    it('gives a player who was not in the round no race snapshot', () => {
        const { context } = createTestGameContext();
        const game = context.liveGameService.createGame('conjugation-race', { minutes: 1, seconds: 0 }, [{ value: 'PRESENT', display: 'Present' }], 4).data!;
        expect(game.getConnectionData('nobody').conjugationRace).toBeUndefined();
    });
});
