import type { GameConnectionData, GameSettings, GameState } from '@verbatim/shared/game';
import { SKIP_COOLDOWN_MS, type LeaderboardValue, type Verb } from '@verbatim/shared/conjugation_race';
import type { Player } from '@verbatim/shared/player';
import type { ServerEvent } from './event_transport';

export interface ConjugationRaceView {
  currentVerb: Verb;
  leaderboard: LeaderboardValue[];
  verbsSeen: number;
  verbsCorrect: number;
  verbsIncorrect: number;
  /** The expected answer to the most recent incorrect submission. */
  correctAnswer: string;
  /** Result of this client's latest submission; seq increases with each one. */
  lastAnswer?: { correct: boolean; seq: number };
  /** This client's most recent answers, oldest first, for the corrected-homework list. */
  history: AnswerRecord[];
  /** An answer has been sent and its reply has not arrived. No other answer is sent meanwhile. */
  answerPending: boolean;
  /** When this client may next skip, in epoch milliseconds; the server enforces the same cooldown. */
  skipAvailableAt: number;
}

/** One submitted answer: the verb asked, what was typed, and the expected form. */
export interface AnswerRecord {
  seq: number;
  verb: Verb;
  input: string;
  correct: boolean;
  correctAnswer: string;
}

/** How many past answers the race keeps for display. */
export const ANSWER_HISTORY_LIMIT = 5;

/** Everything the game UI renders, derived from a join snapshot and the events after it. */
export interface GameView {
  playerId: string;
  settings: GameSettings;
  state: GameState;
  counter: number;
  players: Player[];
  conjugationRace?: ConjugationRaceView;
}

/** This client's own submissions: sent, then answered (with the reply and when it arrived) or failed. Applied in order with server events. */
export type AnswerAction =
  | { name: 'local:answerSent' }
  | { name: 'local:answerFailed' }
  | { name: 'local:answered'; input: string; correct: boolean; correctAnswer: string; nextVerb: Verb; answeredAt: number };

/** Blank answers are skips. */
export const isSkip = (answer: string) => answer.trim() === '';

/** Whether an answer can be sent now: one at a time, and a skip only once the last skip's cooldown has passed. */
export const canSubmit = (race: ConjugationRaceView, answer: string, now = Date.now()) =>
  !race.answerPending && !(isSkip(answer) && now < race.skipAvailableAt);

export type GameAction = ServerEvent | AnswerAction;

export const createInitialView = (snapshot: GameConnectionData): GameView => ({
  playerId: snapshot.playerId,
  settings: snapshot.settings,
  state: snapshot.state,
  counter: snapshot.counter,
  players: snapshot.initialPlayers,
  conjugationRace: snapshot.conjugationRace && { ...snapshot.conjugationRace, correctAnswer: '', history: [], answerPending: false, skipAvailableAt: 0 },
});

const updateRace = (view: GameView, update: Partial<ConjugationRaceView>): GameView =>
  view.conjugationRace ? { ...view, conjugationRace: { ...view.conjugationRace, ...update } } : view;

/** Pure reducer: applies one action to the view. Unknown events leave it unchanged. */
export const reduceGame = (view: GameView, action: GameAction): GameView => {
  switch (action.name) {
    case 'game:playerJoined': {
      const [player] = action.args;
      if (view.players.some(p => p.id === player.id)) return view;
      return { ...view, players: [...view.players, player] };
    }
    case 'game:playerQuit': {
      const [player] = action.args;
      return { ...view, players: view.players.filter(p => p.id !== player.id) };
    }
    case 'game:playerReadyChange': {
      const [{ playerId, newReadyState }] = action.args;
      return { ...view, players: view.players.map(p => p.id === playerId ? { ...p, ready: newReadyState } : p) };
    }
    case 'game:stateChange':
      return { ...view, state: action.args[0] };
    case 'game:counterChange':
      return { ...view, counter: action.args[0] };
    case 'game:destroy':
      return { ...view, state: 'ending' };
    case 'game:conjugationRace:gameStart':
      return {
        ...view,
        conjugationRace: {
          currentVerb: action.args[0],
          leaderboard: view.players.map(p => ({ playerName: p.username, score: 0 })),
          verbsSeen: 1,
          verbsCorrect: 0,
          verbsIncorrect: 0,
          correctAnswer: '',
          history: [],
          answerPending: false,
          skipAvailableAt: 0,
        },
      };
    case 'game:conjugationRace:leaderboardChange':
      return updateRace(view, { leaderboard: action.args[0] });
    case 'game:conjugationRace:verbsSeenChange':
      return updateRace(view, { verbsSeen: action.args[0] });
    case 'game:conjugationRace:verbsCorrectChange':
      return updateRace(view, { verbsCorrect: action.args[0] });
    case 'game:conjugationRace:verbsIncorrectChange': {
      const [{ correctAnswer, newVerbsIncorrect }] = action.args;
      return updateRace(view, { verbsIncorrect: newVerbsIncorrect, correctAnswer });
    }
    case 'local:answerSent':
      return updateRace(view, { answerPending: true });
    case 'local:answerFailed':
      return updateRace(view, { answerPending: false });
    case 'local:answered': {
      const race = view.conjugationRace;
      if (!race) return view;
      const seq = (race.lastAnswer?.seq ?? 0) + 1;
      const record: AnswerRecord = {
        seq,
        verb: race.currentVerb,
        input: action.input,
        correct: action.correct,
        correctAnswer: action.correctAnswer,
      };
      return updateRace(view, {
        currentVerb: action.nextVerb,
        answerPending: false,
        skipAvailableAt: isSkip(action.input) ? action.answeredAt + SKIP_COOLDOWN_MS : race.skipAvailableAt,
        lastAnswer: { correct: action.correct, seq },
        history: [...race.history, record].slice(-ANSWER_HISTORY_LIMIT),
      });
    }
    default:
      return view;
  }
};

export interface GameStore {
  getState(): GameView;
  subscribe(listener: () => void): () => void;
  dispatch(action: GameAction): void;
}

/** Holds a view and notifies subscribers; shaped for React's useSyncExternalStore. */
export const createGameStore = (initial: GameView): GameStore => {
  let view = initial;
  const listeners = new Set<() => void>();
  return {
    getState: () => view,
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    dispatch(action) {
      const next = reduceGame(view, action);
      if (next === view) return;
      view = next;
      listeners.forEach(listener => listener());
    },
  };
};
