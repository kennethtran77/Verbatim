import { ConjugationRace } from "./models/conjugation_race";
import { LiveGameRepository } from "../game/services/live_repository";
import { createInGame } from "../game/handlers";
import { Handlers, fail } from "../../ports/handlers";
import { isAnswerSubmission } from "./controllers/payloads";
import { AnswerSubmission } from "@verbatim/shared/conjugation_race";

/** Conjugation Race's own client events; they reach the race through the game's modeLogic. */
export const createRaceHandlers = (liveRepository: LiveGameRepository): Handlers => {
  const inGame = createInGame(liveRepository);

  return {
    'game:conjugationRace:submitAnswer': {
      validate: isAnswerSubmission,
      handle: inGame(({ player, game }, { verbNumber, answer }: AnswerSubmission) => {
        const race = game.modeLogic;
        if (!(race instanceof ConjugationRace)) return fail('You are not in a Conjugation Race game.');
        if (game.state !== 'active') return fail('This game is not active.');
        return race.submitAnswer(player.id, verbNumber, answer);
      }),
    },
  };
};
