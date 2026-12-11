import { Duration, GameState } from '@verbatim/shared/game';
import { Player } from '@verbatim/shared/player';
import Response from '@verbatim/shared/response';
import { ConnectionState, RequestClient } from './request_client';
import { GameSession } from './game_session';
import { createGameStore, createInitialView, GameAction, GameStore, canSubmit } from './game_store';

/** Everything the UI can ask of the server. Pages reach it through useServices().api. */
export interface Api {
  onConnectionChange(listener: (state: ConnectionState) => void): () => void;
  getPlayer(): Promise<Response<Player>>;
  getGameStatus(gameCode: string): Promise<Response<GameState>>;
  createGame(mode: string, duration: Duration, tenses: string[], maxPlayers: number): Promise<Response<string>>;
  /** Joins (or resumes) a game; the session applies every server event that follows. */
  joinGame(gameCode: string): Promise<Response<GameSession>>;
  /** Leaves the current game, as soon as the connection allows. */
  leaveGame(): void;
}

let sessionCount = 0;

export const createApi = (requests: RequestClient): Api => {
  let connected = false;
  let pendingLeave = false;
  requests.onConnectionChange(state => {
    connected = state === 'connected';
    if (connected && pendingLeave) {
      pendingLeave = false;
      void requests.send('game:leaveGame');
    }
  });
  return {
    onConnectionChange: requests.onConnectionChange,
    getPlayer: () => requests.send('game:getPlayer'),
    getGameStatus: (gameCode: string) => requests.send('game:getStatus', { gameCode }),
    createGame: (mode: string, duration: Duration, tenses: string[], maxPlayers: number) => requests.send('game:createGame', { mode, duration, tenses, maxPlayers }),
    leaveGame: () => {
      if (connected) void requests.send('game:leaveGame');
      else pendingLeave = true;
    },
    joinGame: async (gameCode: string) => {
      // Events that arrive between the reply and the store's creation are applied in order.
      let store: GameStore | undefined;
      const early: GameAction[] = [];
      const { response, unsubscribe } = await requests.sendAndListen(
        'game:joinGame',
        [{ gameCode }],
        event => store ? store.dispatch(event) : early.push(event),
      );
      if (!response.data) return { success: false, message: response.message };

      store = createGameStore(createInitialView(response.data));
      early.forEach(store.dispatch);
      const session: GameSession = {
        id: ++sessionCount,
        store,
        setReady: () => { void requests.send('game:setReady'); },
        async submitAnswer(answer) {
          const race = store!.getState().conjugationRace;
          if (!race || !canSubmit(race, answer)) return;
          store!.dispatch({ name: 'local:answerSent' });
          // The verb number makes the server refuse this answer if it has already moved past the verb on screen.
          const res = await requests.send('game:conjugationRace:submitAnswer', { verbNumber: race.verbsSeen, answer });
          store!.dispatch(res.data
            ? { name: 'local:answered', input: answer, answeredAt: Date.now(), ...res.data }
            : { name: 'local:answerFailed' });
        },
        close: unsubscribe,
      };
      return { success: true, message: response.message, data: session };
    },
  };
};
