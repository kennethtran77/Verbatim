import { ConjugationRaceGame } from "../models/conjugation_race";
import { GameSettings } from "../../game/models/game";
import { VerbService } from "./verb_service";
import { EventEmitterService } from "../../../ports/event_emitter";

export type ConjugationRaceGameFactory = (code: string, settings: GameSettings) => ConjugationRaceGame;

const createConjugationRaceGameFactory = (
    eventEmitter: EventEmitterService,
    verbService: VerbService,
): ConjugationRaceGameFactory =>
    (code, settings) => new ConjugationRaceGame(eventEmitter, verbService, code, settings);

export default createConjugationRaceGameFactory;
