import { GameConnectionData } from "@verbatim/shared/game";
import type { Game } from "./game";
import type { Player } from "./player";

/**
 * A gamemode's rules and per-game state. The base Game owns the lobby and lifecycle;
 * everything that differs between modes lives behind this interface.
 */
export interface GameModeLogic {
    /** Called once when the game becomes active, with the players who are starting. */
    start(players: Player[]): void;
    /** The mode's part of a player's join snapshot. */
    snapshot(playerId: string): Partial<GameConnectionData>;
    /** Saves the finished game to history. */
    save(): Promise<void>;
}

/** Creates a mode's logic for a new game. Modes are registered by id in the composition root. */
export type GameModeFactory = (game: Game) => GameModeLogic;

export type GameModes = Record<string, GameModeFactory>;
