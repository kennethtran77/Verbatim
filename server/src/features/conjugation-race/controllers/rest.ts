import { ok } from "@verbatim/shared/response";
import { RouteBinder } from "../../../ports/router";
import { ConjugationRaceRepository } from "../ports/repository";

/** History routes for finished Conjugation Race games. */
export const createConjugationRaceRoutes = (repository: ConjugationRaceRepository): RouteBinder => router => {
  router.get('/:code/player/:playerId/responses', async ({ pathParams }) => {
    const verbResponses = await repository.getPlayerVerbResponses(pathParams.code, pathParams.playerId);
    return ok('Verb responses retrieved', verbResponses);
  });
  router.get('/:code/history', async ({ pathParams }) => {
    const gameHistory = await repository.getGameHistory(pathParams.code);
    return ok('Game history retrieved', gameHistory);
  });
};
