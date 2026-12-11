import { Game } from "../../game/models/game";
import { VerbResponse } from "@verbatim/shared/conjugation_race";
import { ConjugationRace } from "../models/conjugation_race";

export interface ConjugationRaceRepository {
  // Saves a finished game and its race results
  saveGameData: (game: Game, race: ConjugationRace) => Promise<void>;
  // Retrieves the verb responses for a given player in a given game
  getPlayerVerbResponses: (gameCode: string, playerId: string) => Promise<VerbResponse[]>;
  // Retrieves the full game history (state and all players' verb responses)
  getGameHistory: (gameCode: string) => Promise<any>;
}
