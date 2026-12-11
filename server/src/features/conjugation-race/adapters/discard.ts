import { ConjugationRaceRepository } from "../ports/repository";

/** Keeps no history, for a server run without a database: finished games are dropped and reads find nothing. */
export const createDiscardingConjugationRaceRepository = (): ConjugationRaceRepository => ({
  saveGameData: async () => {},
  getPlayerVerbResponses: async () => [],
  getGameHistory: async () => null,
});
