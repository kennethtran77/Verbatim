import { ok, fail } from "@verbatim/shared/response";
import { RouteBinder } from "../../../ports/router";
import { GameRepository } from "../ports/repository";

/** History routes for finished games. */
export const createGameRoutes = (repository: GameRepository): RouteBinder => router => {
  router.get('/:code', async ({ pathParams }) => {
    const game = await repository.getGameData(pathParams.code);
    return game ? ok('Game found', game) : fail('Game not found');
  });
};
