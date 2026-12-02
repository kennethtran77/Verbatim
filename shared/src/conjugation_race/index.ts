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
