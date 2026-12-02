import { ConjugationRaceGame, Verb } from "../models/conjugation_race";
import { AnswerResult } from "@verbatim/shared/conjugation_race";
import { Game } from "../../game/models/game";
import { Player } from "../../game/models/player";
import { ConjugationRacePlayer } from "../models/player";
import Response from "@verbatim/shared/response";
import { LiveGameRepository } from "../../game/services/live_repository";

export type SubmitAnswerEvent = (playerId: string, answer: string) => Response<AnswerResult>;

const createSubmitAnswerEvent = (
    liveRepository: LiveGameRepository,
): SubmitAnswerEvent => {
    return (playerId, answer) => {
        const getPlayerRes: Response<Player> = liveRepository.getPlayer(playerId);

        if (!getPlayerRes.data) {
            return getPlayerRes as Response as Response<AnswerResult>;
        }

        const player: Player = getPlayerRes.data;

        if (!(player instanceof ConjugationRacePlayer)) {
            return {
                success: false,
                message: "You are not in a Conjugation Race game.",
            };
        }

        const getGameRes: Response<Game> = liveRepository.getGame(player.gameCode);

        if (!getGameRes.data) {
            return getPlayerRes as Response as Response<AnswerResult>;
        }

        const game = getGameRes.data;

        if (!(game instanceof ConjugationRaceGame) || game.state !== 'active') {
            return {
                success: false,
                message: "This game is not active.",
            };
        }

        const currentVerb: Verb = game.verbList[player.verbsSeen - 1];

        // handle player input
        const correct: boolean = game.handlePlayerInput(player, currentVerb, answer);

        // sort the leaderboard
        game.updateLeaderboard();

        // fetch the next verb
        const nextVerb: Verb = game.verbList[player.verbsSeen - 1];

        // success describes the request; a wrong answer is still a successful submission.
        return {
            success: true,
            message: `${correct ? `Correctly` : `Incorrectly`} answered. Generating next verb.`,
            data: { correct, nextVerb },
        };
    };
};

export default createSubmitAnswerEvent;
