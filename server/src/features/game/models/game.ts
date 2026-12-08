import { Player, toPublicPlayer } from "./player";
import { GameModeFactory, GameModeLogic } from "./game_mode";
import { Duration, GameConnectionData, GameSettings, GameState } from "@verbatim/shared/game";
import { ServerEventName, ServerEvents } from "@verbatim/shared/events";
import { EventEmitterService } from "../../../ports/event_emitter";

export { GameState, GameConnectionData, GameSettings, Duration } from "@verbatim/shared/game";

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
  settings: GameSettings;
  startTime: Date;
  endTime: Date;
  /** The rules and state of this game's mode. */
  readonly modeLogic: GameModeLogic;

  constructor(
    protected eventEmitter: EventEmitterService,
    code: string,
    settings: GameSettings,
    createModeLogic: GameModeFactory,
  ) {
    this.code = code;
    this.settings = settings;
    this.modeLogic = createModeLogic(this);
  }

  /** Snapshot public game state; the mode adds only what this player may see. */
  getConnectionData(playerId: string): GameConnectionData {
    return {
      state: this.state,
      counter: this.counter,
      playerId,
      settings: this.settings,
      initialPlayers: [...this.players].map(toPublicPlayer),
      ...this.modeLogic.snapshot(playerId),
    };
  }

  /** Sends an event to every player currently in this game. */
  broadcast<K extends ServerEventName>(eventName: K, ...args: ServerEvents[K]) {
    this.eventEmitter.emit(eventName, [...this.players].map(player => player.id), ...args);
  }

  getPlayer(playerId: string): Player | undefined {
    return [...this.players].find(p => p.id === playerId);
  }

  /** Update game state and notify listeners */
  setState(newState: GameState) {
    this.state = newState;
    this.broadcast('game:stateChange', newState);
  }

  /** Update the countdown counter and notify listeners */
  setCounter(newCounter: number) {
    this.counter = newCounter;
    this.broadcast('game:counterChange', newCounter);
  }

  /** Add a player to the game and notify other players */
  addPlayer(player: Player) {
    this.players.add(player);
    this.broadcast('game:playerJoined', toPublicPlayer(player));
  }

  /** Remove a player from the game and notify the players who remain. Returns the removed player, or null */
  removePlayer(playerId: string): Player | null {
    const player = this.getPlayer(playerId);
    if (!player) return null;

    this.players.delete(player);
    this.broadcast('game:playerQuit', toPublicPlayer(player));
    return player;
  }

  /** Mark a lobby player as ready and notify listeners. Returns true if state changed */
  markPlayerReady(playerId: string): boolean {
    const player = this.getPlayer(playerId);
    if (this.state !== 'waiting' || !player || player.ready) return false;

    player.ready = true;
    this.broadcast('game:playerReadyChange', { playerId, newReadyState: true });
    return true;
  }

  /** True when there are at least 2 players and all are ready */
  allPlayersReady(): boolean {
    return this.players.size > 1 && [...this.players].every(player => player.ready);
  }

  /** Tell this game's players it is being destroyed; call before removing them. */
  notifyDestroyed() {
    this.broadcast('game:destroy');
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

  /** starting → active */
  start(): boolean {
    if (this.state !== 'starting') return false;
    this.startTime = new Date();
    this.setState('active');
    this.setCounter(this.settings.duration.minutes * 60 + this.settings.duration.seconds);
    this.modeLogic.start([...this.players]);
    return true;
  }

  /** active → ending */
  finish(): boolean {
    if (this.state !== 'active') return false;
    this.endTime = new Date();
    this.setState('ending');
    return true;
  }
}
