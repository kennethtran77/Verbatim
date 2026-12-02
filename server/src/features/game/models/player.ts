import { Player as PlayerShape, LobbyPlayer as LobbyPlayerShape } from "@verbatim/shared/player";

// Classes exist so we can check types during runtime via instanceof
export class Player implements PlayerShape {
    id: string;
    gameCode: string;
    username: string;

    constructor(id: string, gameCode: string, username: string) {
        this.id = id;
        this.gameCode = gameCode;
        this.username = username;
    }
}

export class LobbyPlayer extends Player implements LobbyPlayerShape {
    ready: boolean = false;
}

/** The fields other clients may see; gamemode state such as answer history stays on the server. */
export const toPublicPlayer = (player: Player): PlayerShape & { ready?: boolean } => ({
    id: player.id,
    gameCode: player.gameCode,
    username: player.username,
    ...(player instanceof LobbyPlayer ? { ready: player.ready } : {}),
});
