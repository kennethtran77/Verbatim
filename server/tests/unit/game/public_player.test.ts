import { describe, expect, it, vi } from 'vitest';
import { Game } from '../../../src/features/game/models/game';
import { ConjugationRacePlayer } from '../../../src/features/conjugation-race/models/player';

describe('players sent to clients', () => {
    it('omits answer history when a mid-round player quits', () => {
        const emit = vi.fn();
        const game = new Game({ emit }, 'ABC123', {
            mode: 'conjugation-race', tenses: [], duration: { minutes: 1, seconds: 0 }, maxPlayers: 4,
        });
        const player = new ConjugationRacePlayer('player-1', 'ABC123', 'Kiwi');
        player.verbResponses.push({ verb: 'être', input: 'suis', correctAnswer: 'suis', isInputCorrect: true, answerTime: new Date() });
        game.players.add(player);

        game.removePlayer('player-1');

        expect(emit).toHaveBeenCalledWith('game:playerQuit', 'ABC123', { id: 'player-1', gameCode: 'ABC123', username: 'Kiwi' });
    });
});
