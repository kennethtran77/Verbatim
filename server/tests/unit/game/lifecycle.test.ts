import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGameHandlers } from '../../../src/features/game';
import { createTestGameContext, send } from '../../helpers/game_context';
import { Game } from '../../../src/features/game/models/game';

const setup = (playerCount: number) => {
  const emit = vi.fn();
  const { context, saveGameData } = createTestGameContext({ emit });
  const handlers = createGameHandlers(context);
  const setReady = (id: string) => send(handlers, 'game:setReady', id);
  const leave = (id: string) => context.liveGameService.leave(id);
  const game: Game = context.liveGameService.createGame(
    'conjugation-race', { minutes: 1, seconds: 0 }, [{ value: 'PRESENT', display: 'Present' }], 4,
  ).data!;
  const players = Array.from({ length: playerCount }, (_, i) => `player-${i}`);
  players.forEach(id => context.liveGameService.createPlayer(id, game, id));
  const readyAll = () => players.forEach(setReady);
  const gameStarts = () => emit.mock.calls.filter(([name]) => name === 'game:conjugationRace:gameStart').length;
  return { context, emit, handlers, setReady, leave, game, players, readyAll, saveGameData, gameStarts };
};

describe('game lifecycle', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('ignores a repeated ready request instead of running a second countdown', () => {
    const { setReady, game, players, readyAll, gameStarts } = setup(2);
    readyAll();
    setReady(players[0]);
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
    const { leave, game, players, readyAll, saveGameData } = setup(2);
    readyAll();
    vi.advanceTimersByTime(5000);
    vi.advanceTimersByTime(10_000);
    leave(players[1]);
    expect(game.state).toBe('ending');
    const counterAtEnd = game.counter;
    await vi.advanceTimersByTimeAsync(120_000);
    expect(game.counter).toBe(counterAtEnd);
    expect(saveGameData).toHaveBeenCalledExactlyOnceWith(game, game.modeLogic);
  });

  it('saves the round when the last player leaves, then removes the game', async () => {
    const { context, leave, game, players, readyAll, saveGameData } = setup(2);
    readyAll();
    vi.advanceTimersByTime(5000);
    leave(players[0]);
    leave(players[1]);
    await vi.advanceTimersByTimeAsync(0);
    expect(saveGameData).toHaveBeenCalledExactlyOnceWith(game, game.modeLogic);
    expect(context.liveRepository.getGame(game.code)).toBeUndefined();
  });

  it('starts the countdown when the only unready player leaves', () => {
    const { setReady, leave, game, players } = setup(3);
    setReady(players[0]);
    setReady(players[1]);
    leave(players[2]);
    expect(game.state).toBe('starting');
  });

  it('applies the leave rules when a player asks to leave', () => {
    const { handlers, setReady, game, players } = setup(3);
    setReady(players[0]);
    setReady(players[1]);
    expect(send(handlers, 'game:leaveGame', players[2]).success).toBe(true);
    expect(game.state).toBe('starting');
  });

  it('sends game events to the players in the game, and no longer to one who left', () => {
    const { emit, leave, setReady, players } = setup(3);
    leave(players[2]);
    emit.mockClear();
    setReady(players[0]);
    expect(emit).toHaveBeenCalledWith('game:playerReadyChange', [players[0], players[1]], { playerId: players[0], newReadyState: true });
  });

  it('tells the players a game is destroyed before removing them', () => {
    const { context, emit, game, players } = setup(2);
    context.liveGameService.removeGame(game.code);
    expect(emit).toHaveBeenCalledWith('game:destroy', players);
    expect(context.liveRepository.getPlayer(players[0])).toBeUndefined();
  });

  it('replies that a player who is not in a game is not in one', () => {
    const { handlers } = setup(2);
    expect(send(handlers, 'game:setReady', 'stranger')).toEqual({ success: false, message: 'You are not in a game.' });
    expect(send(handlers, 'game:leaveGame', 'stranger')).toEqual({ success: false, message: 'You are not in a game.' });
  });

  it('ignores a leave for a player who already left', () => {
    const { context, leave, game, players } = setup(2);
    leave(players[0]);
    expect(() => leave(players[0])).not.toThrow();
    expect(game.players.size).toBe(1);
    expect(context.liveRepository.getGame(game.code)).toBe(game);
  });

  it('rejects transitions from the wrong state', () => {
    const { game } = setup(2);
    expect(game.finish()).toBe(false);
    expect(game.start()).toBe(false);
    expect(game.cancelCountdown(5)).toBe(false);
    expect(game.state).toBe('waiting');
  });
});
