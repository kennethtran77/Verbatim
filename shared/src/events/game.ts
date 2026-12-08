import { Duration, GameConnectionData, GameState } from "../game";
import { Player } from "../player";
import Response from "../response";

/** Requests a client sends about games: what each sends, and what the server replies. */
export interface GameRequests {
  'game:getPlayer': { payload: undefined; reply: Response<Player> };
  'game:getStatus': { payload: { gameCode: string }; reply: Response<GameState> };
  'game:createGame': {
    payload: { mode: string; duration: Duration; tenses: string[]; maxPlayers: number };
    reply: Response<string>;
  };
  'game:joinGame': { payload: { gameCode: string }; reply: Response<GameConnectionData> };
  'game:leaveGame': { payload: undefined; reply: Response };
  'game:setReady': { payload: undefined; reply: Response };
}

/** Events the server sends about games, with the arguments each carries. */
export interface GameServerEvents {
  'session:ready': [session: { resumeToken: string }];
  'game:playerJoined': [player: Player];
  'game:playerQuit': [player: Player];
  'game:stateChange': [newState: GameState];
  'game:counterChange': [newCounterValue: number];
  'game:destroy': [];
  'game:playerReadyChange': [payload: { playerId: string; newReadyState: boolean }];
}
