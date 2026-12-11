import { describe, expect, it, vi } from 'vitest';
import type { GameConnectionData } from '@verbatim/shared/game';
import type { Verb } from '@verbatim/shared/conjugation_race';
import { SKIP_COOLDOWN_MS } from '@verbatim/shared/conjugation_race';
import { ANSWER_HISTORY_LIMIT, canSubmit, createGameStore, createInitialView, GameAction, reduceGame } from '../../src/api/game_store';
import { createApi } from '../../src/api/api';
import type { RequestClient } from '../../src/api/request_client';

const verb = (infinitive: string): Verb => ({
  infinitive, tense: { value: 'PRESENT', display: 'Présent' }, subject: 'je', pronominal: false,
});

const lobby: GameConnectionData = {
  state: 'waiting',
  counter: 5,
  playerId: 'me',
  settings: { mode: 'conjugation-race', tenses: [], duration: { minutes: 1, seconds: 0 }, maxPlayers: 4 },
  initialPlayers: [{ id: 'me', gameCode: 'ABC123', username: 'Kiwi', ready: false }],
};

const replay = (actions: GameAction[], snapshot = lobby) => actions.reduce(reduceGame, createInitialView(snapshot));

describe('game store', () => {
  it('follows a lobby through a full round', () => {
    const view = replay([
      { name: 'game:playerJoined', args: [{ id: 'them', gameCode: 'ABC123', username: 'Lime', ready: false }] },
      { name: 'game:playerReadyChange', args: [{ playerId: 'me', newReadyState: true }] },
      { name: 'game:stateChange', args: ['starting'] },
      { name: 'game:stateChange', args: ['active'] },
      { name: 'game:counterChange', args: [60] },
      { name: 'game:conjugationRace:gameStart', args: [verb('être')] },
      { name: 'game:conjugationRace:verbsSeenChange', args: [2] },
      { name: 'game:conjugationRace:verbsIncorrectChange', args: [{ correctAnswer: 'suis', newVerbsIncorrect: 1 }] },
      { name: 'local:answered', input: 'sui', correct: false, correctAnswer: 'suis', nextVerb: verb('avoir'), answeredAt: 0 },
      { name: 'game:conjugationRace:leaderboardChange', args: [[{ playerName: 'Lime', score: 1 }, { playerName: 'Kiwi', score: 0 }]] },
    ]);

    expect(view.state).toBe('active');
    expect(view.counter).toBe(60);
    expect(view.players.map(p => [p.id, p.ready])).toEqual([['me', true], ['them', false]]);
    expect(view.conjugationRace).toMatchObject({
      currentVerb: verb('avoir'),
      verbsSeen: 2,
      verbsIncorrect: 1,
      correctAnswer: 'suis',
      lastAnswer: { correct: false, seq: 1 },
      history: [{ seq: 1, verb: verb('être'), input: 'sui', correct: false, correctAnswer: 'suis' }],
      leaderboard: [{ playerName: 'Lime', score: 1 }, { playerName: 'Kiwi', score: 0 }],
    });
  });

  it('ignores a duplicate join and removes players who quit', () => {
    const me = lobby.initialPlayers[0];
    const view = replay([
      { name: 'game:playerJoined', args: [me] },
      { name: 'game:playerQuit', args: [me] },
    ]);
    expect(view.players).toEqual([]);
  });

  it('resumes from a mid-round snapshot without a previous answer to flash', () => {
    const view = createInitialView({
      ...lobby,
      state: 'active',
      conjugationRace: { currentVerb: verb('être'), leaderboard: [], verbsSeen: 4, verbsCorrect: 3, verbsIncorrect: 0 },
    });
    expect(view.conjugationRace).toMatchObject({ verbsCorrect: 3, correctAnswer: '' });
    expect(view.conjugationRace!.lastAnswer).toBeUndefined();
    expect(view.conjugationRace!.history).toEqual([]);
  });

  it('records each answer separately, even with the same expected answer', () => {
    const wrong: GameAction = { name: 'local:answered', input: '', correct: false, correctAnswer: 'suis', nextVerb: verb('être'), answeredAt: 0 };
    const view = replay([{ name: 'game:conjugationRace:gameStart', args: [verb('être')] }, wrong, wrong]);
    expect(view.conjugationRace!.lastAnswer).toEqual({ correct: false, seq: 2 });
    expect(view.conjugationRace!.history.map(r => r.seq)).toEqual([1, 2]);
  });

  it('keeps each answer with the verb it answered, and only the most recent few', () => {
    const answers: GameAction[] = Array.from({ length: ANSWER_HISTORY_LIMIT + 2 }, (_, i) => ({
      name: 'local:answered', input: `in${i}`, correct: i % 2 === 0, correctAnswer: `ok${i}`, nextVerb: verb(`v${i + 1}`), answeredAt: 0,
    }));
    const view = replay([{ name: 'game:conjugationRace:gameStart', args: [verb('v0')] }, ...answers]);
    const history = view.conjugationRace!.history;

    expect(history).toHaveLength(ANSWER_HISTORY_LIMIT);
    expect(history[0]).toEqual({ seq: 3, verb: verb('v2'), input: 'in2', correct: true, correctAnswer: 'ok2' });
    expect(history[ANSWER_HISTORY_LIMIT - 1].verb).toEqual(verb(`v${ANSWER_HISTORY_LIMIT + 1}`));
    expect(view.conjugationRace!.currentVerb).toEqual(verb(`v${ANSWER_HISTORY_LIMIT + 2}`));
  });

  it('notifies subscribers only when the view changes', () => {
    const store = createGameStore(createInitialView(lobby));
    const listener = vi.fn();
    store.subscribe(listener);
    store.dispatch({ name: 'session:ready', args: [{ resumeToken: 'secret' }] });
    expect(listener).not.toHaveBeenCalled();
    store.dispatch({ name: 'game:counterChange', args: [4] });
    expect(listener).toHaveBeenCalledOnce();
    expect(store.getState().counter).toBe(4);
  });
});

describe('answer submission', () => {
  const start: GameAction = { name: 'game:conjugationRace:gameStart', args: [verb('être')] };
  const answered = (input: string, answeredAt: number): GameAction =>
    ({ name: 'local:answered', input, correct: false, correctAnswer: 'suis', nextVerb: verb('avoir'), answeredAt });

  it('allows one answer in flight at a time', () => {
    const sent = replay([start, { name: 'local:answerSent' }]).conjugationRace!;
    expect(canSubmit(sent, 'suis')).toBe(false);
    expect(canSubmit(replay([start, { name: 'local:answerSent' }, answered('x', 0)]).conjugationRace!, 'ai')).toBe(true);
    expect(canSubmit(replay([start, { name: 'local:answerSent' }, { name: 'local:answerFailed' }]).conjugationRace!, 'suis')).toBe(true);
  });

  it('holds back a skip, but not a typed answer, until the cooldown after a skip has passed', () => {
    const race = replay([start, { name: 'local:answerSent' }, answered('  ', 1000)]).conjugationRace!;
    expect(race.skipAvailableAt).toBe(1000 + SKIP_COOLDOWN_MS);
    expect(canSubmit(race, '', 1000 + SKIP_COOLDOWN_MS - 1)).toBe(false);
    expect(canSubmit(race, 'ai', 1000 + SKIP_COOLDOWN_MS - 1)).toBe(true);
    expect(canSubmit(race, '', 1000 + SKIP_COOLDOWN_MS)).toBe(true);
    expect(replay([start, answered('x', 1000)]).conjugationRace!.skipAvailableAt).toBe(0);
  });

  it('sends the verb number, and drops a second submit while the first awaits its reply', async () => {
    let reply!: () => void;
    const send = vi.fn((event: string) => event === 'game:conjugationRace:submitAnswer'
      ? new Promise(resolve => { reply = () => resolve({ success: true, message: '', data: { correct: true, correctAnswer: 'suis', nextVerb: verb('avoir') } }); })
      : Promise.resolve({ success: false, message: '' }));
    const handler = {
      onConnectionChange: () => () => {},
      send,
      sendAndListen: async () => ({
        response: { success: true, message: '', data: { ...lobby, state: 'active', conjugationRace: { currentVerb: verb('être'), leaderboard: [], verbsSeen: 1, verbsCorrect: 0, verbsIncorrect: 0 } } },
        unsubscribe: () => {},
      }),
    } as unknown as RequestClient;
    const session = (await createApi(handler).joinGame('ABC123')).data!;

    const first = session.submitAnswer('suis');
    await session.submitAnswer('ai');
    expect(send).toHaveBeenCalledOnce();
    expect(send).toHaveBeenCalledWith('game:conjugationRace:submitAnswer', { verbNumber: 1, answer: 'suis' });

    reply();
    await first;
    expect(session.store.getState().conjugationRace).toMatchObject({ answerPending: false, currentVerb: verb('avoir') });
  });
});
