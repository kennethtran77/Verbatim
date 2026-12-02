import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { AddressInfo } from 'node:net';
import { Server } from 'socket.io';
import { createSocketIOConnectionHandler } from '../src/adapters/socket_io/connection';
import { createSocketIOEventEmitter } from '../src/adapters/socket_io/event_emitter';
import { createGameContext, GameContext } from '../src/features/game';
import createMemLiveGameRepository from '../src/features/game/services/live_repository';
import { createPlayerSessionService } from '../src/features/game/services/player_session_service';
import { ConjugationRaceGame } from '../src/features/conjugation-race/models/conjugation_race';
import { ConjugationRacePlayer } from '../src/features/conjugation-race/models/player';
import { createSocketEventHandler } from '../../client/src/api/socket';
import { ConnectionState, EventHandler } from '../../client/src/api/event_handler';
import initApi from '../../client/src/api/api';

// Exercise the actual client transport, server adapter and game handlers without Postgres.
describe('game reconnection over Socket.IO', () => {
    let io: Server;
    let context: GameContext;
    let url: string;
    let storage: Map<string, string>;

    beforeEach(async () => {
        storage = new Map();
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => storage.get(key) ?? null,
            setItem: (key: string, value: string) => storage.set(key, value),
        });
        const http = createServer();
        io = new Server(http);
        const namespace = io.of('/api');
        context = createGameContext('prod', createSocketIOEventEmitter(namespace), {
            liveGameRepository: createMemLiveGameRepository(),
            gameRepository: { saveGameData: vi.fn().mockResolvedValue(undefined), getGameData: vi.fn() },
            conjugationRaceRepository: { saveGameData: vi.fn().mockResolvedValue(undefined), getGameHistory: vi.fn(), getPlayerVerbResponses: vi.fn() },
        });
        namespace.on('connection', createSocketIOConnectionHandler(context, createPlayerSessionService(randomUUID, 2500)));
        await new Promise<void>(resolve => http.listen(0, '127.0.0.1', resolve));
        url = `http://127.0.0.1:${(http.address() as AddressInfo).port}/api`;
    });

    afterEach(async () => {
        io.of('/api').disconnectSockets(true);
        await new Promise<void>(resolve => io.close(() => resolve()));
        vi.unstubAllGlobals();
    });

    const connect = async (fresh = false) => {
        if (fresh) storage.clear();
        const client = createSocketEventHandler(url);
        let state: ConnectionState = 'connecting';
        const unsubscribe = client.onConnectionChange(value => { state = value; });
        await vi.waitFor(() => expect(state).toBe('connected'));
        unsubscribe();
        return client;
    };

    const createGame = async (client: EventHandler) => {
        const created = await client.emit('game:createGame', {
            mode: 'conjugation-race', duration: { minutes: 2, seconds: 0 }, tenses: ['PRESENT'], maxPlayers: 2,
        });
        expect(created.success).toBe(true);
        const joined = await client.emit('game:joinGame', { gameCode: created.data! });
        expect(joined.success).toBe(true);
        return { game: context.liveRepository.getGame(created.data!).data! as ConjugationRaceGame, playerId: joined.data!.playerId };
    };

    const activate = (game: ConjugationRaceGame) => {
        // Convert real domain players without starting the wall-clock round timer.
        game.state = 'active';
        game.counter = 83;
        game.leaderboard = [...game.players].map(player => {
            const converted = context.liveGameService.convertPlayer(player, 'conjugation-race').data! as ConjugationRacePlayer;
            return converted;
        });
    };

    it('transfers the same player to a new tab and disconnects the previous tab', async () => {
        const first = await connect();
        const { game, playerId } = await createGame(first);
        const originalToken = storage.get('verbatim.resumeToken')!;
        let firstState: ConnectionState = 'connecting';
        const unsubscribe = first.onConnectionChange(state => { firstState = state; });

        const second = await connect();
        const joined = await second.emit('game:joinGame', { gameCode: game.code });
        expect(joined.success).toBe(true);
        expect(joined.data!.playerId).toBe(playerId);
        expect(storage.get('verbatim.resumeToken')).toBe(originalToken);
        await vi.waitFor(() => expect(firstState).toBe('unavailable'));
        expect((await first.emit('game:getPlayer')).success).toBe(false);
        expect((await second.emit('game:getPlayer')).data?.id).toBe(playerId);
        expect(game.players.size).toBe(1);
        unsubscribe();
    });

    it('resumes a closed tab in a fresh tab using persistent storage before the grace period expires', async () => {
        const first = await connect();
        const { game, playerId } = await createGame(first);
        activate(game);
        await first.emit('game:conjugationRace:submitAnswer', '');
        const originalToken = storage.get('verbatim.resumeToken');
        const originalPlayer = context.liveRepository.getPlayer(playerId).data;

        // Simulate the old tab disappearing without allowing its client to reconnect.
        const originalSocket = [...io.of('/api').sockets.values()].find(socket => socket.rooms.has(playerId))!;
        originalSocket.disconnect(true);
        expect(game.players.size).toBe(1);

        // A fresh tab has no tab-scoped token; only localStorage survives.
        vi.stubGlobal('sessionStorage', { getItem: () => null, setItem: vi.fn() });
        const reopened = await connect();
        const resumed = await reopened.emit('game:joinGame', { gameCode: game.code });
        expect(resumed.success).toBe(true);
        expect(resumed.data).toMatchObject({
            playerId, state: 'active', counter: 83,
            conjugationRace: { verbsSeen: 2, verbsIncorrect: 1, currentVerb: game.verbList[1] },
        });
        expect(storage.get('verbatim.resumeToken')).toBe(originalToken);
        expect(context.liveRepository.getPlayer(playerId).data).toBe(originalPlayer);
        expect(game.players.size).toBe(1);
        await new Promise(resolve => setTimeout(resolve, 2600));
        expect(context.liveRepository.getPlayer(playerId).data).toBe(originalPlayer);
    });

    it('reopens an active game with the same identity, full progress and private event delivery', async () => {
        const first = await connect();
        const { game, playerId } = await createGame(first);
        const originalToken = storage.get('verbatim.resumeToken')!;
        const opponent = await connect(true);
        await opponent.emit('game:joinGame', { gameCode: game.code });
        activate(game);
        // A wrong answer is a successful request with an incorrect result.
        const answered = await first.emit('game:conjugationRace:submitAnswer', '');
        expect(answered).toMatchObject({ success: true, data: { correct: false, nextVerb: game.verbList[1] } });
        const player = context.liveRepository.getPlayer(playerId).data! as ConjugationRacePlayer;
        const originalPlayer = player;
        expect(player.verbsSeen).toBe(2);

        storage.set('verbatim.resumeToken', originalToken);
        const reopened = await connect();
        const resumed = await reopened.emit('game:joinGame', { gameCode: game.code });
        expect(resumed.data).toMatchObject({
            playerId, state: 'active', counter: 83,
            conjugationRace: { verbsSeen: 2, verbsIncorrect: 1, currentVerb: game.verbList[1] },
        });
        expect(resumed.data!.conjugationRace!.leaderboard).toHaveLength(2);
        expect(resumed.data!.initialPlayers.every(p => !('verbResponses' in p))).toBe(true);
        expect(context.liveRepository.getPlayer(playerId).data).toBe(originalPlayer);
        expect(game.players.size).toBe(2);
        const privateEvent = vi.fn();
        const opponentPrivateEvent = vi.fn();
        reopened.listen('game:conjugationRace:verbsSeenChange', privateEvent);
        opponent.listen('game:conjugationRace:verbsSeenChange', opponentPrivateEvent);
        await reopened.emit('game:conjugationRace:submitAnswer', '');
        expect(privateEvent).toHaveBeenCalledWith(3);
        expect(opponentPrivateEvent).not.toHaveBeenCalled();
        // Expiry of the replaced transport must not remove the resumed player.
        await new Promise(resolve => setTimeout(resolve, 2600));
        expect(game.players.size).toBe(2);
        expect(game.state).toBe('active');
    });

    it('automatically reconnects a dropped transport without buffering offline answers', async () => {
        const client = await connect();
        const { game, playerId } = await createGame(client);
        activate(game);
        let state: ConnectionState = 'connected';
        const unsubscribe = client.onConnectionChange(value => { state = value; });
        const socket = [...io.of('/api').sockets.values()][0];
        socket.conn.close();
        await vi.waitFor(() => expect(state).toBe('disconnected'));
        expect(game.players.size).toBe(1);
        expect((await client.emit('game:conjugationRace:submitAnswer', '')).success).toBe(false);
        await vi.waitFor(() => expect(state).toBe('connected'), { timeout: 2500 });
        const resumed = await client.emit('game:joinGame', { gameCode: game.code });
        expect(resumed.data!.playerId).toBe(playerId);
        expect(resumed.data!.conjugationRace!.verbsSeen).toBe(1);
        unsubscribe();
    });

    it('expires absent players, rejects late active-game reentry, and leaves immediately when asked', async () => {
        const first = await connect();
        const { game, playerId } = await createGame(first);
        const token = storage.get('verbatim.resumeToken')!;
        const second = await connect(true);
        await second.emit('game:joinGame', { gameCode: game.code });
        activate(game);
        const originalSocket = [...io.of('/api').sockets.values()].find(socket => socket.rooms.has(playerId))!;
        originalSocket.disconnect(true);
        expect(game.players.size).toBe(2);
        await vi.waitFor(() => expect(game.players.size).toBe(1), { timeout: 3500 });
        expect(game.state).toBe('ending');
        storage.set('verbatim.resumeToken', token);
        const late = await connect();
        expect((await late.emit('game:joinGame', { gameCode: game.code })).success).toBe(false);
        expect((await second.emit('game:leaveGame')).success).toBe(true);
        expect(context.liveRepository.getGame(game.code).success).toBe(false);
    });

    it('resumes ready state in a full lobby and rejects joining another game without leaving', async () => {
        const client = await connect();
        const { game, playerId } = await createGame(client);
        await client.emit('game:setReady');
        game.settings.maxPlayers = 1;
        const resumed = await client.emit('game:joinGame', { gameCode: game.code });
        expect(resumed.data!.initialPlayers).toContainEqual(expect.objectContaining({ id: playerId, ready: true }));
        expect(game.players.size).toBe(1);
        const other = context.liveGameService.createGame('conjugation-race', { minutes: 1, seconds: 0 }, game.settings.tenses, 2).data!;
        expect((await client.emit('game:joinGame', { gameCode: other.code })).success).toBe(false);
    });

    it('rejects a new player once the lobby reaches the chosen player limit', async () => {
        const host = await connect();
        const { game } = await createGame(host);
        expect(game.settings.maxPlayers).toBe(2);
        expect((await (await connect(true)).emit('game:joinGame', { gameCode: game.code })).success).toBe(true);
        const third = await (await connect(true)).emit('game:joinGame', { gameCode: game.code });
        expect(third).toMatchObject({ success: false, message: 'The game is already full.' });
        expect(game.players.size).toBe(2);
    });

    it('honors an explicit leave requested while offline on the next connection', async () => {
        const client = await connect();
        const api = initApi(client);
        const { game } = await createGame(client);
        let state: ConnectionState = 'connected';
        const unsubscribe = api.onConnectionChange(value => { state = value; });
        [...io.of('/api').sockets.values()][0].conn.close();
        await vi.waitFor(() => expect(state).toBe('disconnected'));
        api.leaveGame();
        await vi.waitFor(() => expect(context.liveRepository.getGame(game.code).success).toBe(false), { timeout: 2500 });
        unsubscribe();
    });

    it('delivers updates between receiving a resume snapshot and mounting UI listeners', async () => {
        const client = await connect();
        const { game } = await createGame(client);
        // A round can start while React is mounting the resumed game page.
        game.setState('active');
        game.setCounter(42);
        // A following acknowledgement confirms preceding server packets were processed.
        await client.emit('game:getPlayer');
        const stateChange = vi.fn();
        const counterChange = vi.fn();
        client.listen('game:stateChange', stateChange);
        client.listen('game:counterChange', counterChange);
        expect(stateChange).toHaveBeenCalledExactlyOnceWith('active');
        expect(counterChange).toHaveBeenCalledExactlyOnceWith(42);
        client.unlisten('game:stateChange');
        client.listen('game:stateChange', stateChange);
        expect(stateChange).toHaveBeenCalledTimes(1);
    });
});
