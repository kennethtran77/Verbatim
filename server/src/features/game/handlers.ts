import Response, { fail, ok } from "@verbatim/shared/response";
import { GameState } from "@verbatim/shared/game";
import { Game } from "./models/game";
import { Player, toPublicPlayer } from "./models/player";
import { LiveGameRepository } from "./ports/live_repository";
import { Tense, tenses as allTenses } from "@verbatim/shared/tenses";
import { isCreateGamePayload, isGameCodePayload } from "./controllers/payloads";
import type { GameContext } from ".";
import { Handlers } from "../../ports/handlers";

/** The sender of an in-game action, and the game they are in. */
export interface InGame {
  player: Player;
  game: Game;
}

/**
 * Wraps a handler for an action only a player in a game can take: it is called with the sender's
 * player and game, and a sender who is not in a game gets "You are not in a game." instead.
 */
export const createInGame = (live: LiveGameRepository) =>
  <P, Res extends Response<unknown>>(handle: (sender: InGame, payload: P) => Res) =>
    (playerId: string, payload: P): Res | Response<never> => {
      const player = live.getPlayer(playerId);
      const game = player && live.getGame(player.gameCode);
      if (!player || !game) return fail('You are not in a game.');
      return handle({ player, game }, payload);
    };

const MIN_SECONDS = 30;
const MAX_SECONDS = 300;
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 30;

const statusMessages: Record<GameState, string> = {
  waiting: 'The game is accepting players.',
  starting: 'The game has already started.',
  active: 'The game has already started.',
  ending: 'The game is currently ending.',
};

/** The tenses with these values, or undefined if any value is not a tense. */
const findTenses = (values: string[]): Tense[] | undefined => {
  const found = values.map(value => allTenses.find(tense => tense.value === value));
  return found.every(tense => tense !== undefined) ? found as Tense[] : undefined;
};

export const createGameHandlers = ({
  liveRepository, liveGameService, gameModes, generateUsername, logger,
}: GameContext): Handlers => {
  const inGame = createInGame(liveRepository);

  return {
    'game:getPlayer': {
      handle: inGame(({ player }) => ok('Successfully fetched player.', toPublicPlayer(player))),
    },

    'game:getStatus': {
      validate: isGameCodePayload,
      handle: (_playerId, { gameCode }) => {
        const game = liveRepository.getGame(gameCode);
        if (!game) return fail('No game with the given code exists.');
        return ok(statusMessages[game.state], game.state);
      },
    },

    'game:createGame': {
      validate: isCreateGamePayload,
      handle: (_playerId, { mode, duration, tenses, maxPlayers }) => {
        if (!Object.keys(gameModes).includes(mode)) return fail('Invalid gamemode.');
        const seconds = duration.minutes * 60 + duration.seconds;
        if (seconds < MIN_SECONDS) return fail(`The game must be at least ${MIN_SECONDS} seconds long.`);
        if (seconds > MAX_SECONDS) return fail('The game cannot be longer than 5 minutes.');
        if (maxPlayers < MIN_PLAYERS) return fail(`The game must allow at least ${MIN_PLAYERS} players.`);
        if (maxPlayers > MAX_PLAYERS) return fail(`The game cannot have more than ${MAX_PLAYERS} players.`);
        if (!tenses.length) return fail('The game must contain at least one tense.');

        const chosenTenses = findTenses(tenses);
        if (!chosenTenses) return fail('Invalid tenses.');

        const game = liveGameService.createGame({ mode, duration, tenses: chosenTenses, maxPlayers });
        return ok('Created new game', game.code);
      },
    },

    'game:joinGame': {
      validate: isGameCodePayload,
      handle: (playerId, { gameCode }) => {
        const game = liveRepository.getGame(gameCode);
        if (!game) return fail('No game with the given code exists.');

        // A player already in this game is resuming it, from a new tab or after a reconnect.
        const existing = liveRepository.getPlayer(playerId);
        if (existing) {
          if (existing.gameCode !== gameCode) return fail('Leave your current game before joining another.');
          return ok('Resumed game.', game.getConnectionData(playerId));
        }

        if (game.state !== 'waiting') return fail('The game has already started.');
        if (game.players.size >= game.settings.maxPlayers) return fail('The game is already full.');

        const player = liveGameService.createPlayer(playerId, game, generateUsername());
        logger.info(`player ${player.username}, ${player.id} joined game ${game.code}`);
        return ok('Joined game', game.getConnectionData(player.id));
      },
    },

    'game:setReady': {
      handle: inGame(({ player, game }) => {
        if (game.state === 'active' || game.state === 'ending') {
          return fail('Cannot change ready state once game has started.');
        }
        game.markPlayerReady(player.id);
        liveGameService.startCountdownIfAllReady(game);
        return ok("Set player's ready status to true.");
      }),
    },

    'game:leaveGame': {
      handle: inGame(({ player }) => {
        liveGameService.leave(player.id);
        return ok('Left game.');
      }),
    },
  };
};
