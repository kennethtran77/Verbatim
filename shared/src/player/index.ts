/** A player as every client sees them. */
export interface Player {
  id: string;
  gameCode: string;
  username: string;
  /** Whether they have readied up in the lobby. */
  ready: boolean;
}
