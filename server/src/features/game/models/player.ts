import { Player as PlayerShape } from "@verbatim/shared/player";

/** A player in a game. Gamemode-specific progress is kept by the mode, not on the player. */
export class Player implements PlayerShape {
    id: string;
    gameCode: string;
    username: string;
    ready = false;

    constructor(id: string, gameCode: string, username: string) {
        this.id = id;
        this.gameCode = gameCode;
        this.username = username;
    }
}

/** The fields other clients may see. */
export const toPublicPlayer = (player: Player): PlayerShape & { ready: boolean } => ({
    id: player.id,
    gameCode: player.gameCode,
    username: player.username,
    ready: player.ready,
});
