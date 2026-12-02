import { describe, it, expect } from 'vitest';
import createPostgresConjugationRaceRepository from '../../../src/features/conjugation-race/adapters/postgres';
import { ConjugationRaceGame } from '../../../src/features/conjugation-race/models/conjugation_race';
import { ConjugationRacePlayer } from '../../../src/features/conjugation-race/models/player';
import createVerbService from '../../../src/features/conjugation-race/services/verb_service';
import { EventEmitterService } from '../../../src/ports/event_emitter';
import { getTestPool } from '../../helpers/test_db';

const noopEmitter: EventEmitterService = { emit: () => {} };
const verbService = createVerbService();

describe('PostgresConjugationRaceRepository', () => {
    const pool = getTestPool();
    const repo = createPostgresConjugationRaceRepository(pool);

    const buildGame = (code: string) => {
        const game = new ConjugationRaceGame(noopEmitter, verbService, repo, code, {
            mode: 'conjugation-race',
            tenses: [{ display: 'Indicatif Présent', value: 'PRESENT' }],
            duration: { minutes: 1, seconds: 0 },
            maxPlayers: 4,
        });
        game.state = 'ending';
        game.startTime = new Date('2026-01-01T00:00:00Z');
        game.endTime = new Date('2026-01-01T00:01:00Z');
        const player = new ConjugationRacePlayer('player-1', code, 'Kiwi');
        player.verbResponses.push({
            verb: game.verbList[0].infinitive, input: 'x', correctAnswer: 'y', isInputCorrect: false, answerTime: new Date(),
        });
        game.leaderboard = [player];
        return game;
    };

    const countGames = async (code: string) =>
        Number((await pool.query('SELECT COUNT(*) FROM game WHERE code = $1;', [code])).rows[0].count);

    it('saves a game with its players and answers', async () => {
        await repo.saveGameData(buildGame('RACE01'));
        expect(await countGames('RACE01')).toBe(1);
        await expect(repo.getPlayerVerbResponses('RACE01', 'player-1')).resolves.toHaveLength(1);
    });

    it('rolls back every row when any insert fails', async () => {
        const game = buildGame('RACE02');
        // Violates the verbs_seen CHECK constraint after the game and verb rows are inserted.
        game.leaderboard[0].verbsSeen = -1;
        await expect(repo.saveGameData(game)).rejects.toThrow();
        expect(await countGames('RACE02')).toBe(0);
        const verbs = await pool.query('SELECT COUNT(*) FROM verb WHERE game_code = $1;', ['RACE02']);
        expect(Number(verbs.rows[0].count)).toBe(0);
    });
});
