import { Pool } from "pg";
import { Verb, VerbResponse } from "../models/conjugation_race";
import { ConjugationRaceRepository } from "../ports/repository";
import { insertGameRows, withTransaction } from "../../game/adapters/postgres";

const createPostgresConjugationRaceRepository = (
    pool: Pool,
): ConjugationRaceRepository => {
    return {
        async saveGameData(game, race) {
            await withTransaction(pool, async client => {
                await insertGameRows(client, game);
                await client.query('INSERT INTO conjugation_race_game VALUES ($1);', [game.code]);

                for (let index = 0; index < race.verbList.length; index++) {
                    const verb: Verb = race.verbList[index];
                    await client.query(
                        'INSERT INTO verb VALUES ($1, $2, $3, $4, $5, $6);',
                        [index + 1, verb.infinitive, verb.tense.value, verb.subject, verb.pronominal, game.code]
                    );
                }

                for (const player of race.standings) {
                    await client.query(
                        'INSERT INTO conjugation_race_player VALUES ($1, $2, $3, $4);',
                        [player.playerId, player.username, player.verbsSeen, game.code]
                    );
                    for (let index = 0; index < player.verbResponses.length; index++) {
                        const verbResponse = player.verbResponses[index];
                        await client.query(
                            'INSERT INTO verb_response VALUES ($1, $2, $3, $4, $5, $6, $7);',
                            [player.playerId, game.code, index + 1, verbResponse.input, verbResponse.correctAnswer, verbResponse.isInputCorrect, verbResponse.answerTime]
                        );
                    }
                }
            });
        },
        async getPlayerVerbResponses(gameCode, playerId) {
            try {
                const result = await pool.query(
                    `SELECT vr.verb_id, v.infinitive, v.tense, v.subject,
                        vr.input, vr.correct_answer, vr.is_input_correct, vr.answer_time
                    FROM verb_response vr
                    JOIN verb v ON v.id = vr.verb_id AND v.game_code = vr.game_code
                    WHERE vr.game_code = $1 AND vr.player_id = $2
                    ORDER BY vr.verb_id;`,
                    [gameCode, playerId]
                );

                const verbResponses: VerbResponse[] = result.rows.map((row: any) => ({
                    verb: row.infinitive,
                    input: row.input,
                    correctAnswer: row.correct_answer,
                    isInputCorrect: row.is_input_correct,
                    answerTime: row.answer_time
                }));
                return verbResponses;
            } catch (err) {
                console.error(`Failed to get verb responses for player ${playerId} in game ${gameCode}:`, err);
                throw err;
            }
        },
        async getGameHistory(gameCode) {
            // TODO
        }
    }
};

export default createPostgresConjugationRaceRepository;
