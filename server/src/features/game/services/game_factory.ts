import { Game, Duration, GameSettings } from "../models/game";
import Response from "@verbatim/shared/response";
import { Tense } from "../models/tenses";
import { GameCodeGeneratorService } from "./code_generator";
import { EventEmitterService } from "../../../ports/event_emitter";
import { GameModes } from "../models/game_mode";

export type GameFactory = (mode: string, duration: Duration, tenses: Tense[], maxPlayers: number) => Response<Game>;

const createGameFactory = (
    generateGameCode: GameCodeGeneratorService,
    eventEmitter: EventEmitterService,
    gameModes: GameModes,
): GameFactory => (mode, duration, tenses, maxPlayers) => {
    const createModeLogic = gameModes[mode];
    if (!createModeLogic) {
        return { success: false, message: 'Invalid gamemode.' };
    }

    const settings: GameSettings = { mode, tenses, duration, maxPlayers };
    return {
        success: true,
        message: "Created new game",
        data: new Game(eventEmitter, generateGameCode(), settings, createModeLogic),
    };
};

export default createGameFactory;
