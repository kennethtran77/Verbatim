import { Tense } from "../tenses";

export interface LeaderboardValue {
  playerName: string;
  score: number;
}

export interface Verb {
  infinitive: string;
  tense: Tense;
  subject: Subject;
  pronominal: boolean;
}

/** An answer to one verb of the race. An empty or blank answer skips the verb. */
export interface AnswerSubmission {
  /** Which verb this answers, counting from 1 (the player's verbsSeen when it was shown). An answer for a verb already passed is refused. */
  verbNumber: number;
  answer: string;
}

/** How long after a skip the same player must wait to skip again. */
export const SKIP_COOLDOWN_MS = 2000;

/** The server's reply to a submitted answer. */
export interface AnswerResult {
  correct: boolean;
  /** The expected form of the verb that was answered, so the client can show a correction. */
  correctAnswer: string;
  nextVerb: Verb;
}

/** Represents a user's submitted input to a verb question. */
export interface VerbResponse {
  verb: string;
  input: string;
  correctAnswer: string;
  isInputCorrect: boolean;
  answerTime: Date;
}

export type Subject = 'je' | 'tu' | 'il' | 'elle' | 'on' | 'nous' | 'vous' | 'ils' | 'elles';
