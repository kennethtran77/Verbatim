import { AnswerResult, AnswerSubmission, LeaderboardValue, Verb } from "../conjugation_race";
import Response from "../response";

/** Requests a client sends during a Conjugation Race: what each sends, and what the server replies. */
export interface ConjugationRaceRequests {
  'game:conjugationRace:submitAnswer': { payload: AnswerSubmission; reply: Response<AnswerResult> };
}

/** Events the server sends during a Conjugation Race, with the arguments each carries. */
export interface ConjugationRaceServerEvents {
  'game:conjugationRace:leaderboardChange': [leaderboard: LeaderboardValue[]];
  'game:conjugationRace:verbsSeenChange': [verbsSeen: number];
  'game:conjugationRace:verbsCorrectChange': [verbsCorrect: number];
  'game:conjugationRace:verbsIncorrectChange': [payload: { correctAnswer: string; newVerbsIncorrect: number }];
  'game:conjugationRace:gameStart': [firstVerb: Verb];
}
