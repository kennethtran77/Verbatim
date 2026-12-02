import createCreateGameEvent, { CreateGameEvent } from './events/create_game';
import createGetGameStatusEvent, { GetGameStatusEvent } from './events/get_game_status';
import createJoinGameEvent, { JoinGameEvent } from './events/join_game';
import createQuitGameEvent, { QuitGameEvent } from './events/quit_game';
import createSetReadyEvent, { SetReadyEvent } from './events/set_ready';
import createGameCodeGenerator, { GameCodeGeneratorService } from './services/code_generator';
import createGameFactory from './services/game_factory';
import createLiveGameService, { LiveGameService } from './services/live_game_service';
import { LiveGameRepository } from './services/live_repository';
import createUsernameGenerator, { UsernameGeneratorService } from './services/name_generator';
import createTenseStore, { TenseStore } from './services/tense_store';
import { GameModes } from './models/game_mode';
import { tenses } from './models/tenses';
import createConsoleLogger from '../../adapters/console/logger';
import { Logger } from '../../ports/logger';
import { EventEmitterService } from '../../ports/event_emitter';
import { EventListenerService } from '../../ports/event_listener';

export interface GameEvents {
    handleJoinGameEvent: JoinGameEvent;
    handleCreateGameEvent: CreateGameEvent;
    handleQuitGameEvent: QuitGameEvent;
    handleGetGameStatusEvent: GetGameStatusEvent;
    handleSetReadyEvent: SetReadyEvent;
}

export interface GameContext {
    liveGameService: LiveGameService;
    liveRepository: LiveGameRepository;
    /** Registered gamemodes by id */
    gameModes: GameModes;
    tenseStore: TenseStore;
    logger: Logger;
    generateGameCode: GameCodeGeneratorService;
    generateUsername: UsernameGeneratorService;
    eventEmitter: EventEmitterService;
}

const names: string[] = ["Apple", "Banana", "Pear", "Kiwi", "Grapefruit", "Watermelon", "Grape", "Strawberry", "Peach", "Lemon", "Lime"];

export const createGameEvents = (
    eventListener: EventListenerService,
    context: GameContext,
): GameEvents => ({
    handleJoinGameEvent: createJoinGameEvent(eventListener, context.generateUsername, context.liveGameService, context.liveRepository, context.logger),
    handleCreateGameEvent: createCreateGameEvent(Object.keys(context.gameModes), context.tenseStore, context.liveGameService),
    handleQuitGameEvent: createQuitGameEvent(eventListener, context.liveGameService, context.liveRepository, context.logger),
    handleGetGameStatusEvent: createGetGameStatusEvent(context.liveRepository),
    handleSetReadyEvent: createSetReadyEvent(context.liveGameService, context.liveRepository),
});

export const createGameContext = (
    env: 'prod' | 'dev',
    eventEmitter: EventEmitterService,
    liveRepository: LiveGameRepository,
    gameModes: GameModes,
): GameContext => {
    const logger = createConsoleLogger(env);
    const generateGameCode = createGameCodeGenerator((gameCode: string) => Boolean(liveRepository.getGame(gameCode).data));
    const liveGameService: LiveGameService = createLiveGameService(
        liveRepository,
        createGameFactory(generateGameCode, eventEmitter, gameModes),
        logger,
    );

    return {
        liveGameService,
        liveRepository,
        gameModes,
        tenseStore: createTenseStore(tenses),
        logger,
        generateGameCode,
        generateUsername: createUsernameGenerator(names),
        eventEmitter,
    };
};
