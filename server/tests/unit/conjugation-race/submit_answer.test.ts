import { describe, expect, it } from 'vitest';
import { SKIP_COOLDOWN_MS } from '@verbatim/shared/conjugation_race';
import { ConjugationRace } from '../../../src/features/conjugation-race/models/conjugation_race';
import { createVerbService } from '../../../src/features/conjugation-race/services/verb_service';
import { Game } from '../../../src/features/game/models/game';
import { Player } from '../../../src/features/game/models/player';
import { EventEmitterService } from '../../../src/ports/event_emitter';
import { ConjugationRaceRepository } from '../../../src/features/conjugation-race/ports/repository';

const noopEmitter: EventEmitterService = { emit: () => {} };
const unusedRepository: ConjugationRaceRepository = { saveGameData: async () => {}, getPlayerVerbResponses: async () => [], getGameHistory: async () => [] };

/** A started race with one player, on a clock the test moves by hand. */
const startRace = () => {
  const clock = { time: 1_000_000 };
  const verbService = createVerbService();
  const game = new Game(noopEmitter, 'RACE01', {
    mode: 'conjugation-race',
    tenses: [{ display: 'Indicatif présent', value: 'PRESENT' }],
    duration: { minutes: 1, seconds: 0 },
    maxPlayers: 4,
  }, created => new ConjugationRace(created, noopEmitter, verbService, unusedRepository, () => clock.time));
  const race = game.modeLogic as ConjugationRace;
  race.start([new Player('p1', 'RACE01', 'Kiwi')]);
  game.setState('active');
  const answerTo = (n: number) => verbService.conjugateVerb(race.verbList[n - 1]);
  return { game, race, clock, answerTo };
};

describe('ConjugationRace.submitAnswer', () => {
  it('marks an answer against the verb it names and moves on', () => {
    const { race, answerTo } = startRace();
    const reply = race.submitAnswer('p1', 1, answerTo(1));
    expect(reply).toMatchObject({ success: true, data: { correct: true, nextVerb: race.verbList[1] } });
    expect(race.getProgress('p1')!.verbsSeen).toBe(2);
  });

  it('refuses an answer for a verb already passed, without marking the current one', () => {
    const { race, answerTo } = startRace();
    race.submitAnswer('p1', 1, 'x');
    // A second submission sent before the first reply arrived still names verb 1.
    expect(race.submitAnswer('p1', 1, answerTo(2)).success).toBe(false);
    expect(race.getProgress('p1')).toMatchObject({ verbsSeen: 2, verbsCorrect: 0, verbsIncorrect: 1 });
    expect(race.submitAnswer('p1', 2, answerTo(2))).toMatchObject({ success: true, data: { correct: true } });
  });

  it('refuses an answer for a verb not yet reached', () => {
    const { race } = startRace();
    expect(race.submitAnswer('p1', 2, 'x').success).toBe(false);
    expect(race.getProgress('p1')!.verbsSeen).toBe(1);
  });

  it('refuses a skip within the cooldown of the last skip, and allows it after', () => {
    const { race, clock } = startRace();
    expect(race.submitAnswer('p1', 1, '').success).toBe(true);
    clock.time += SKIP_COOLDOWN_MS - 1;
    expect(race.submitAnswer('p1', 2, '  ').success).toBe(false);
    expect(race.getProgress('p1')!.verbsSeen).toBe(2);
    clock.time += 1;
    expect(race.submitAnswer('p1', 2, '').success).toBe(true);
  });

  it('never makes a typed answer wait, even right after a skip', () => {
    const { race } = startRace();
    race.submitAnswer('p1', 1, '');
    expect(race.submitAnswer('p1', 2, 'x').success).toBe(true);
    expect(race.submitAnswer('p1', 3, 'y').success).toBe(true);
  });

  it('refuses answers once the round is over', () => {
    const { game, race, answerTo } = startRace();
    game.setState('ending');
    expect(race.submitAnswer('p1', 1, answerTo(1))).toEqual({ success: false, message: 'This game is not active.' });
  });

  it('refuses a player who is not in the round', () => {
    const { race } = startRace();
    expect(race.submitAnswer('nobody', 1, 'x').success).toBe(false);
  });
});
