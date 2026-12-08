import IApi from './index';

import { Duration } from '@verbatim/shared/game';
import { EventHandler } from './event_handler';
import { GameSession } from './game';
import { createGameStore, createInitialView, GameAction, GameStore, canSubmit } from './game_store';

let sessionCount = 0;

const initApi = (eventHandler: EventHandler): IApi => {
  let connected = false;
  let pendingLeave = false;
  eventHandler.onConnectionChange(state => {
    connected = state === 'connected';
    if (connected && pendingLeave) {
      pendingLeave = false;
      void eventHandler.emit('game:leaveGame');
    }
  });
  return {
    onConnectionChange: eventHandler.onConnectionChange,
    getPlayer: () => eventHandler.emit('game:getPlayer'),
    getGameStatus: (gameCode: string) => eventHandler.emit('game:getStatus', { gameCode }),
    createGame: (mode: string, duration: Duration, tenses: string[], maxPlayers: number) => eventHandler.emit('game:createGame', { mode, duration, tenses, maxPlayers }),
    leaveGame: () => {
      if (connected) void eventHandler.emit('game:leaveGame');
      else pendingLeave = true;
    },
    joinGame: async (gameCode: string) => {
      // Events that arrive between the reply and the store's creation are applied in order.
      let store: GameStore | undefined;
      const early: GameAction[] = [];
      const { response, unsubscribe } = await eventHandler.emitAndListen(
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
        setReady: () => { void eventHandler.emit('game:setReady'); },
        async submitAnswer(answer) {
          const race = store!.getState().conjugationRace;
          if (!race || !canSubmit(race, answer)) return;
          store!.dispatch({ name: 'local:answerSent' });
          // The verb number makes the server refuse this answer if it has already moved past the verb on screen.
          const res = await eventHandler.emit('game:conjugationRace:submitAnswer', { verbNumber: race.verbsSeen, answer });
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

export default initApi;
