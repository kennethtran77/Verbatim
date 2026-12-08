import { Player } from "../player";
import { LeaderboardValue, Verb } from "../conjugation_race";
import { Tense } from "../tenses";

export type GameState = 'waiting' | 'starting' | 'active' | 'ending';

/** The data that a player will receive when they join a game */
export interface GameConnectionData {
  state: GameState;
  initialPlayers: Player[];
  counter: number;
  conjugationRace?: ConjugationRaceSnapshot;
  playerId: string;
  settings: GameSettings;
}

export interface ConjugationRaceSnapshot {
  currentVerb: Verb;
  leaderboard: LeaderboardValue[];
  verbsSeen: number;
  verbsCorrect: number;
  verbsIncorrect: number;
}

export interface GameSettings {
  mode: string;
  tenses: Tense[];
  duration: Duration;
  maxPlayers: number;
}

export interface Duration {
  minutes: number;
  seconds: number;
}

export const gameModes = [
  'conjugation-race'
] as const;

/** The id of a game mode, e.g. 'conjugation-race'. */
export type GameMode = typeof gameModes[number];

export const GAME_CODE_LENGTH = 6;
