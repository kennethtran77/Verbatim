import { createLiveGameService, LiveGameService } from './services/live_game_service';
import { LiveGameRepository } from './ports/live_repository';
import { createUsernameGenerator, GenerateUsername } from './services/name_generator';
import { GameModes } from './models/game_mode';
import { Logger } from '../../ports/logger';
import { EventEmitterService } from '../../ports/event_emitter';

export { createGameHandlers } from './handlers';

/** What the game feature's handlers work with. */
export interface GameContext {
  liveGameService: LiveGameService;
  liveRepository: LiveGameRepository;
  /** Registered gamemodes by id */
  gameModes: GameModes;
  logger: Logger;
  generateUsername: GenerateUsername;
}

const names: string[] = ["Apple", "Banana", "Pear", "Kiwi", "Grapefruit", "Watermelon", "Grape", "Strawberry", "Peach", "Lemon", "Lime"];

export const createGameContext = (
  logger: Logger,
  eventEmitter: EventEmitterService,
  liveRepository: LiveGameRepository,
  gameModes: GameModes,
): GameContext => ({
  liveGameService: createLiveGameService(liveRepository, gameModes, eventEmitter, logger),
  liveRepository,
  gameModes,
  logger,
  generateUsername: createUsernameGenerator(names),
});
