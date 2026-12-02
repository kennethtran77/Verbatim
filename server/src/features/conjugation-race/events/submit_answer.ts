import Response from "@verbatim/shared/response";
import { AnswerResult } from "@verbatim/shared/conjugation_race";
import { ConjugationRace } from "../models/conjugation_race";
import { LiveGameRepository } from "../../game/services/live_repository";

export type SubmitAnswerEvent = (playerId: string, answer: string) => Response<AnswerResult>;

const createSubmitAnswerEvent = (
    liveRepository: LiveGameRepository,
): SubmitAnswerEvent => {
    return (playerId, answer) => {
        const player = liveRepository.getPlayer(playerId).data;
        const game = player && liveRepository.getGame(player.gameCode).data;
        if (!game) {
            return { success: false, message: "You are not in a game." };
        }

        const race = game.modeLogic;
        if (!(race instanceof ConjugationRace)) {
            return { success: false, message: "You are not in a Conjugation Race game." };
        }
        if (game.state !== 'active') {
            return { success: false, message: "This game is not active." };
        }

        const result = race.submitAnswer(playerId, answer);
        if (!result) {
            return { success: false, message: "You are not in this round." };
        }

        // success describes the request; a wrong answer is still a successful submission.
        return {
            success: true,
            message: `${result.correct ? `Correctly` : `Incorrectly`} answered. Generating next verb.`,
            data: result,
        };
    };
};

export default createSubmitAnswerEvent;
