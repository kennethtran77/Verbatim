import { Game } from "../../game/models/game";
import { GameModeLogic } from "../../game/models/game_mode";
import { Player } from "../../game/models/player";
import { AnswerResult, SKIP_COOLDOWN_MS } from "@verbatim/shared/conjugation_race";
import Response from "@verbatim/shared/response";
import { LeaderboardValue, Verb, VerbResponse } from "@verbatim/shared/conjugation_race";
import { EventEmitterService } from "../../../ports/event_emitter";
import { VerbService } from "../services/verb_service";
import { ConjugationRaceRepository } from "../ports/repository";
import { fail, ok } from "../../../ports/handlers";

export { LeaderboardValue, Verb, VerbResponse, Subject } from "@verbatim/shared/conjugation_race";

/** One player's progress through the race. */
export interface RaceProgress {
  playerId: string;
  username: string;
  verbsSeen: number;
  verbsCorrect: number;
  verbsIncorrect: number;
  verbResponses: VerbResponse[];
  /** When this player may next skip, in epoch milliseconds. */
  skipAvailableAt: number;
}

/** Conjugation Race rules: every player works through the same verb list; most correct wins. */
export class ConjugationRace implements GameModeLogic {
  verbList: Verb[];
  /** Progress for everyone who started, sorted by verbs correct. Players who leave keep their place. */
  standings: RaceProgress[] = [];

  constructor(
    private game: Game,
    private eventEmitter: EventEmitterService,
    private verbService: VerbService,
    private repository: ConjugationRaceRepository,
    private now: () => number = Date.now,
  ) {
    this.verbList = verbService.generateUniqueVerbs(100, game.settings.tenses);
  }

  start(players: Player[]) {
    this.standings = players.map(player => ({
      playerId: player.id,
      username: player.username,
      verbsSeen: 1,
      verbsCorrect: 0,
      verbsIncorrect: 0,
      verbResponses: [],
      skipAvailableAt: 0,
    }));
    this.game.broadcast('game:conjugationRace:gameStart', this.verbList[0]);
  }

  snapshot(playerId: string) {
    const progress = this.getProgress(playerId);
    if (!progress) return {};
    return {
      conjugationRace: {
        currentVerb: this.currentVerb(progress),
        verbsSeen: progress.verbsSeen,
        verbsCorrect: progress.verbsCorrect,
        verbsIncorrect: progress.verbsIncorrect,
        leaderboard: this.leaderboard(),
      },
    };
  }

  save() {
    return this.repository.saveGameData(this.game, this);
  }

  getProgress(playerId: string): RaceProgress | undefined {
    return this.standings.find(progress => progress.playerId === playerId);
  }

  leaderboard(): LeaderboardValue[] {
    return this.standings.map(progress => ({ playerName: progress.username, score: progress.verbsCorrect }));
  }

  /**
   * Checks a player's answer to their current verb and advances them to the next one.
   * Refuses an answer for a verb the player has already passed, so a late or repeated submission
   * is never marked against a verb they have not seen, and a skip within SKIP_COOLDOWN_MS of the last.
   */
  submitAnswer(playerId: string, verbNumber: number, input: string): Response<AnswerResult> {
    const progress = this.getProgress(playerId);
    if (!progress) return fail('You are not in this round.');
    if (verbNumber !== progress.verbsSeen) return fail('That verb has already been answered.');

    const skipped = input.trim() === '';
    if (skipped) {
      if (this.now() < progress.skipAvailableAt) return fail('Wait a moment before skipping again.');
      progress.skipAvailableAt = this.now() + SKIP_COOLDOWN_MS;
    }

    const verb = this.currentVerb(progress);
    const answers = this.verbService.acceptedAnswers(verb);
    const correctAnswer = answers[0];
    const correct = answers.some(answer => stripAccents(answer) === stripAccents(input));

    progress.verbsSeen += 1;
    this.eventEmitter.emit('game:conjugationRace:verbsSeenChange', [playerId], progress.verbsSeen);
    progress.verbResponses.push({
      verb: verb.infinitive,
      input,
      correctAnswer,
      isInputCorrect: correct,
      answerTime: new Date(),
    });

    if (correct) {
      progress.verbsCorrect += 1;
      this.eventEmitter.emit('game:conjugationRace:verbsCorrectChange', [playerId], progress.verbsCorrect);
    } else {
      progress.verbsIncorrect += 1;
      this.eventEmitter.emit('game:conjugationRace:verbsIncorrectChange', [playerId], { correctAnswer, newVerbsIncorrect: progress.verbsIncorrect });
    }

    if (progress.verbsSeen >= this.verbList.length) {
      this.verbList = this.verbList.concat(this.verbService.generateUniqueVerbs(100, this.game.settings.tenses));
    }

    // Stable in-place sort, so tied players keep their previous order.
    this.standings.sort((a, b) => b.verbsCorrect - a.verbsCorrect);
    this.game.broadcast('game:conjugationRace:leaderboardChange', this.leaderboard());

    // success describes the request; a wrong answer is still a successful submission.
    return ok(`${correct ? 'Correctly' : 'Incorrectly'} answered.`, { correct, correctAnswer, nextVerb: this.currentVerb(progress) });
  }

  private currentVerb(progress: RaceProgress): Verb {
    return this.verbList[progress.verbsSeen - 1];
  }
}

const stripAccents = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, "");

/** Registers Conjugation Race as a gamemode. */
export const createConjugationRaceMode = (
  eventEmitter: EventEmitterService,
  verbService: VerbService,
  repository: ConjugationRaceRepository,
  now: () => number = Date.now,
) => (game: Game): ConjugationRace => new ConjugationRace(game, eventEmitter, verbService, repository, now);
