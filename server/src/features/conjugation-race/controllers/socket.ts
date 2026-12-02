import { EventBinder, EventListenerService } from "../../../ports/event_listener";
import { ConjugationRaceEvents } from "..";
import { INVALID_REQUEST } from "../../game/controllers/payloads";

export const createConjugationRaceEventBinder = (
    events: ConjugationRaceEvents
): EventBinder => (eventListener: EventListenerService) => {
    eventListener.listen('game:conjugationRace:submitAnswer', (playerId, answer) => {
        if (typeof answer !== 'string') return INVALID_REQUEST;
        return events.handleSubmitAnswer(playerId, answer);
    });
};
