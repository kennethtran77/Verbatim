import { describe, it, expect } from 'vitest';
import createPostgresConjugationRaceRepository from '../../../src/features/conjugation-race/adapters/postgres';
import { ConjugationRace } from '../../../src/features/conjugation-race/models/conjugation_race';
import { Game } from '../../../src/features/game/models/game';
import { Player } from '../../../src/features/game/models/player';
import createVerbService from '../../../src/features/conjugation-race/services/verb_service';
import { EventEmitterService } from '../../../src/ports/event_emitter';
import { getTestPool } from '../../helpers/test_db';

const noopEmitter: EventEmitterService = { emit: () => {} };
const verbService = createVerbService();

describe('PostgresConjugationRaceRepository', () => {
    const pool = getTestPool();
    const repo = createPostgresConjugationRaceRepository(pool);

    const buildGame = (code: string) => {
        const game = new Game(noopEmitter, code, {
            mode: 'conjugation-race',
            tenses: [{ display: 'Indicatif Présent', value: 'PRESENT' }],
            duration: { minutes: 1, seconds: 0 },
            maxPlayers: 4,
        }, created => new ConjugationRace(created, noopEmitter, verbService, repo));
        const race = game.modeLogic as ConjugationRace;
        game.state = 'ending';
        game.startTime = new Date('2026-01-01T00:00:00Z');
        game.endTime = new Date('2026-01-01T00:01:00Z');
        race.start([new Player('player-1', code, 'Kiwi')]);
        race.submitAnswer('player-1', 'x');
        return { game, race };
    };

    const countGames = async (code: string) =>
        Number((await pool.query('SELECT COUNT(*) FROM game WHERE code = $1;', [code])).rows[0].count);

    it('saves a game with its players and answers', async () => {
        const { game, race } = buildGame('RACE01');
        await repo.saveGameData(game, race);
        expect(await countGames('RACE01')).toBe(1);
        await expect(repo.getPlayerVerbResponses('RACE01', 'player-1')).resolves.toHaveLength(1);
    });

    it('rolls back every row when any insert fails', async () => {
        const { game, race } = buildGame('RACE02');
        // Violates the verbs_seen CHECK constraint after the game and verb rows are inserted.
        race.getProgress('player-1')!.verbsSeen = -1;
        await expect(repo.saveGameData(game, race)).rejects.toThrow();
        expect(await countGames('RACE02')).toBe(0);
        const verbs = await pool.query('SELECT COUNT(*) FROM verb WHERE game_code = $1;', ['RACE02']);
        expect(Number(verbs.rows[0].count)).toBe(0);
    });
});
