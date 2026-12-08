import createGameCodeGenerator, { GenerateGameCode } from './services/code_generator';
import createGameFactory from './services/game_factory';
import createLiveGameService, { LiveGameService } from './services/live_game_service';
import { LiveGameRepository } from './services/live_repository';
import createUsernameGenerator, { GenerateUsername } from './services/name_generator';
import createTenseStore, { TenseStore } from './services/tense_store';
import { GameModes } from './models/game_mode';
import { tenses } from './models/tenses';
import { Logger } from '../../ports/logger';
import { EventEmitterService } from '../../ports/event_emitter';

export { createGameHandlers } from './handlers';

export interface GameContext {
  liveGameService: LiveGameService;
  liveRepository: LiveGameRepository;
  /** Registered gamemodes by id */
  gameModes: GameModes;
  tenseStore: TenseStore;
  logger: Logger;
  generateGameCode: GenerateGameCode;
  generateUsername: GenerateUsername;
  eventEmitter: EventEmitterService;
}

const names: string[] = ["Apple", "Banana", "Pear", "Kiwi", "Grapefruit", "Watermelon", "Grape", "Strawberry", "Peach", "Lemon", "Lime"];

export const createGameContext = (
  logger: Logger,
  eventEmitter: EventEmitterService,
  liveRepository: LiveGameRepository,
  gameModes: GameModes,
): GameContext => {
  const generateGameCode = createGameCodeGenerator((gameCode: string) => Boolean(liveRepository.getGame(gameCode)));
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
