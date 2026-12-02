import { Game, GameData } from "../models/game";
import { Pool, PoolClient } from 'pg';
import { GameRepository } from "../ports/repository";

/** Runs queries in one transaction, so a failure leaves no partial game record. */
export const withTransaction = async <T>(pool: Pool, work: (client: PoolClient) => Promise<T>): Promise<T> => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await work(client);
        await client.query('COMMIT');
        return result;
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
};

/** Inserts the base game rows; gamemode adapters call this inside their own transaction. */
export const insertGameRows = async (client: PoolClient, game: Game) => {
    const gameSeconds = game.settings.duration.minutes * 60 + game.settings.duration.seconds;
    await client.query(
        'INSERT INTO game VALUES ($1, $2, $3, $4, $5, $6, $7);',
        [game.code, game.settings.mode, game.settings.maxPlayers, gameSeconds, game.state, game.startTime, game.endTime]
    );
    for (const tense of game.settings.tenses) {
        await client.query('INSERT INTO tense VALUES ($1, $2);', [tense.value, game.code]);
    }
};

const createPostgresGameRepository = (
    pool: Pool
): GameRepository => {
    return {
        async saveGameData(game) {
            await withTransaction(pool, client => insertGameRows(client, game));
        },
        async getGameData(gameCode) {
            const result = await pool.query(
                'SELECT * FROM game WHERE code = $1;',
                [gameCode]
            );

            if (result.rows.length === 0) {
                return null;
            }
            const gameRow = result.rows[0];

            const tensesResult = await pool.query(
                'SELECT * FROM tense WHERE game_code = $1;',
                [gameCode]
            );
            const tenses: string[] = tensesResult.rows.map((row: any) => row.tense);

            const gameData: GameData = {
                code: gameRow.code,
                mode: gameRow.mode,
                tenses: tenses,
                duration: {
                    minutes: Math.floor(gameRow.duration / 60),
                    seconds: gameRow.duration % 60
                },
                maxPlayers: gameRow.max_players,
                startTime: gameRow.start_time,
                endTime: gameRow.end_time,
            };
            return gameData;
        }
    }
};

export default createPostgresGameRepository;
