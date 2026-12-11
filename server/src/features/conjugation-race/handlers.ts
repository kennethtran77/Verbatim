import { ConjugationRace } from "./models/conjugation_race";
import { LiveGameRepository } from "../game/ports/live_repository";
import { createInGame } from "../game/handlers";
import { Handlers } from "../../ports/handlers";
import { fail } from "@verbatim/shared/response";
import { isAnswerSubmission } from "./controllers/payloads";

/** Conjugation Race's own client events; they reach the race through the game's modeLogic. */
export const createRaceHandlers = (liveRepository: LiveGameRepository): Handlers => {
  const inGame = createInGame(liveRepository);

  return {
    'game:conjugationRace:submitAnswer': {
      validate: isAnswerSubmission,
      handle: inGame(({ player, game }, { verbNumber, answer }) => {
        const race = game.modeLogic;
        if (!(race instanceof ConjugationRace)) return fail('You are not in a Conjugation Race game.');
        return race.submitAnswer(player.id, verbNumber, answer);
      }),
    },
  };
};
