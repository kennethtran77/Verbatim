import { describe, expect, it, vi } from 'vitest';
import { Game } from '../../../src/features/game/models/game';
import { Player } from '../../../src/features/game/models/player';
import { noGameMode } from '../../helpers/game_context';

describe('players sent to clients', () => {
  it('sends only public fields when a player quits', () => {
    const emit = vi.fn();
    const game = new Game({ emit }, 'ABC123', {
      mode: 'conjugation-race', tenses: [], duration: { minutes: 1, seconds: 0 }, maxPlayers: 4,
    }, noGameMode);
    const player = Object.assign(new Player('player-1', 'ABC123', 'Kiwi'), { secret: 'server-only' });
    game.players.add(player);
    game.players.add(new Player('player-2', 'ABC123', 'Lime'));

    game.removePlayer('player-1');

    expect(emit).toHaveBeenCalledWith('game:playerQuit', ['player-2'], { id: 'player-1', gameCode: 'ABC123', username: 'Kiwi', ready: false });
  });
});
