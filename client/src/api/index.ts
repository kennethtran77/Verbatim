import { Player } from "@verbatim/shared/player";
import { GameContext } from "./game";
import Response from "@verbatim/shared/response";
import { Duration, GameState } from "@verbatim/shared/game";
import { ConnectionState } from './event_handler';

interface IApi {
    onConnectionChange(listener: (state: ConnectionState) => void): () => void;
    getPlayer(): Promise<Response<Player>>;
    getGameStatus(gameCode: string): Promise<Response<GameState>>;
    createGame(mode: string, duration: Duration, tenses: string[], maxPlayers: number): Promise<Response<string>>;
    joinGame(gameCode: string): Promise<Response<GameContext>>;
    leaveGame(): void;
}

export default IApi;
