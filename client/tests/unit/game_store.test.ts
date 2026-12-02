import { describe, expect, it, vi } from 'vitest';
import type { GameConnectionData } from '@verbatim/shared/game';
import type { Verb } from '@verbatim/shared/conjugation_race';
import { createGameStore, createInitialView, GameAction, reduceGame } from '../../src/api/game_store';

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
            { name: 'game:playerJoined', args: [{ id: 'them', gameCode: 'ABC123', username: 'Lime' }] },
            { name: 'game:playerReadyChange', args: [{ playerId: 'me', newReadyState: true }] },
            { name: 'game:stateChange', args: ['starting'] },
            { name: 'game:stateChange', args: ['active'] },
            { name: 'game:counterChange', args: [60] },
            { name: 'game:conjugationRace:gameStart', args: [verb('être')] },
            { name: 'game:conjugationRace:verbsSeenChange', args: [2] },
            { name: 'game:conjugationRace:verbsIncorrectChange', args: [{ correctAnswer: 'suis', newVerbsIncorrect: 1 }] },
            { name: 'local:answered', correct: false, nextVerb: verb('avoir') },
            { name: 'game:conjugationRace:leaderboardChange', args: [[{ playerName: 'Lime', score: 1 }, { playerName: 'Kiwi', score: 0 }]] },
        ]);

        expect(view.state).toBe('active');
        expect(view.counter).toBe(60);
        expect(view.players.map(p => [p.id, p.ready])).toEqual([['me', true], ['them', undefined]]);
        expect(view.conjugationRace).toMatchObject({
            currentVerb: verb('avoir'),
            verbsSeen: 2,
            verbsIncorrect: 1,
            correctAnswer: 'suis',
            lastAnswer: { correct: false, seq: 1 },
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
    });

    it('records each answer separately, even with the same expected answer', () => {
        const wrong: GameAction = { name: 'local:answered', correct: false, nextVerb: verb('être') };
        const view = replay([{ name: 'game:conjugationRace:gameStart', args: [verb('être')] }, wrong, wrong]);
        expect(view.conjugationRace!.lastAnswer).toEqual({ correct: false, seq: 2 });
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
