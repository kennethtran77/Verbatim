import { GameEvents, GameContext } from "..";
import { EventBinder, EventListenerService } from "../../../ports/event_listener";
import { toPublicPlayer } from "../models/player";
import { INVALID_REQUEST, isCreateGamePayload, isGameCodePayload } from "./payloads";

const createGameEventBinder = (
    gameContext: GameContext,
    events: GameEvents
): EventBinder => (eventListener: EventListenerService) => {
    eventListener.listen("game:getPlayer", (playerId) => {
        const res = gameContext.liveRepository.getPlayer(playerId);
        return res.data ? { ...res, data: toPublicPlayer(res.data) } : res;
    });

    eventListener.listen('game:getStatus', (playerId, payload) => {
        if (!isGameCodePayload(payload)) return INVALID_REQUEST;
        return events.handleGetGameStatusEvent(payload.gameCode);
    });

    eventListener.listen('game:createGame', (playerId, payload) => {
        if (!isCreateGamePayload(payload)) return INVALID_REQUEST;
        const { mode, duration, tenses, maxPlayers } = payload;
        return events.handleCreateGameEvent(mode, duration, tenses, maxPlayers);
    });

    eventListener.listen('game:joinGame', (playerId, payload) => {
        if (!isGameCodePayload(payload)) return INVALID_REQUEST;
        return events.handleJoinGameEvent(playerId, payload.gameCode);
    });

    eventListener.listen('game:setReady', (playerId) => {
        return events.handleSetReadyEvent(playerId);
    });

    eventListener.listen('game:leaveGame', (playerId) => {
        return events.handleQuitGameEvent(playerId);
    });
};

export default createGameEventBinder;
