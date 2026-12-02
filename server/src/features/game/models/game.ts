import { LobbyPlayer, Player, toPublicPlayer } from "./player";
import { Duration, GameConnectionData, GameSettings, GameState } from "@verbatim/shared/game";
import { EventEmitterService } from "../../../ports/event_emitter";

export { GameState, GameConnectionData, GameSettings, Duration, gameModes, GameMode } from "@verbatim/shared/game";

export class GameData {
    code: string;
    mode: string;
    tenses: string[];
    duration: Duration;
    maxPlayers: number;
    startTime: Date;
    endTime: Date;
}

export class Game {
    code: string;
    state: GameState = 'waiting';
    counter: number = 10;
    players: Set<Player> = new Set();
    playersReady: number = 0;
    settings: GameSettings;
    startTime: Date;
    endTime: Date;

    constructor(
        protected eventEmitter: EventEmitterService,
        code: string,
        settings: GameSettings,
    ) {
        this.code = code;
        this.settings = settings;
    }

    /** Snapshot public game state without exposing other players' answer histories. */
    getConnectionData(playerId: string): GameConnectionData {
        return {
            state: this.state,
            counter: this.counter,
            playerId,
            settings: this.settings,
            initialPlayers: [...this.players].map(toPublicPlayer),
        };
    }

    /** Update game state and notify listeners */
    setState(newState: GameState) {
        this.state = newState;
        this.eventEmitter.emit('game:stateChange', this.code, newState);
    }

    /** Update the countdown counter and notify listeners */
    setCounter(newCounter: number) {
        this.counter = newCounter;
        this.eventEmitter.emit('game:counterChange', this.code, newCounter);
    }

    /** Add a player to the game and notify other players */
    addPlayer(player: Player) {
        this.players.add(player);
        this.eventEmitter.emit('game:playerJoined', this.code, toPublicPlayer(player));
    }

    /** Remove a player from the game and notify other players. Returns the removed player, or null */
    removePlayer(playerId: string): Player | null {
        const player = [...this.players].find(p => p.id === playerId);
        if (!player) return null;

        if (player instanceof LobbyPlayer && player.ready) {
            this.playersReady -= 1;
        }
        this.players.delete(player);
        this.eventEmitter.emit('game:playerQuit', this.code, toPublicPlayer(player));
        return player;
    }

    /** Mark a lobby player as ready and notify listeners. Returns true if state changed */
    markPlayerReady(playerId: string): boolean {
        const player = [...this.players].find(p => p.id === playerId);
        if (!(player instanceof LobbyPlayer) || player.ready) return false;

        player.ready = true;
        this.playersReady += 1;
        this.eventEmitter.emit('game:playerReadyChange', this.code, { playerId, newReadyState: true });
        return true;
    }

    /** True when there are at least 2 players and all are ready */
    allPlayersReady(): boolean {
        return this.players.size > 1 && this.playersReady === this.players.size;
    }

    /** Notify listeners that this game is being destroyed. */
    notifyDestroyed() {
        this.eventEmitter.emit('game:destroy', this.code);
    }

    /*
     * Lifecycle transitions. Each is guarded by the current state and returns whether it applied,
     * so a repeated or out-of-order request is a no-op instead of corrupting the game.
     * LiveGameService owns the timers that drive these.
     */

    /** waiting → starting */
    beginCountdown(seconds: number): boolean {
        if (this.state !== 'waiting') return false;
        this.setCounter(seconds);
        this.setState('starting');
        return true;
    }

    /** starting → waiting */
    cancelCountdown(seconds: number): boolean {
        if (this.state !== 'starting') return false;
        this.setState('waiting');
        this.setCounter(seconds);
        return true;
    }

    /** starting → active, with players already converted to the gamemode */
    start(convertedPlayers: Player[]): boolean {
        if (this.state !== 'starting') return false;
        this.startTime = new Date();
        this.setState('active');
        this.setCounter(this.settings.duration.minutes * 60 + this.settings.duration.seconds);
        this.onStart(convertedPlayers);
        return true;
    }

    /** active → ending */
    finish(): boolean {
        if (this.state !== 'active') return false;
        this.endTime = new Date();
        this.setState('ending');
        return true;
    }

    /** Gamemode hook, called once the game is active. */
    protected onStart(_convertedPlayers: Player[]) {}
}
