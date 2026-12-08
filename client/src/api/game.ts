import type { GameStore } from "./game_store";

/** A joined game: its live view and the actions this player can take in it. */
export interface GameSession {
  /** Unique per join, so UI state can reset when a reconnect produces a new session. */
  id: number;
  store: Pick<GameStore, 'getState' | 'subscribe'>;
  setReady(): void;
  /** Answers the verb on screen; a blank answer skips it. Does nothing while an answer is in flight, or for a skip during the skip cooldown. */
  submitAnswer(answer: string): Promise<void>;
  /** Stops applying server events; call when the session is no longer displayed. */
  close(): void;
}
