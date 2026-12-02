import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { AddressInfo } from 'node:net';
import { Server } from 'socket.io';
import { io as connectClient, Socket as ClientSocket } from 'socket.io-client';
import { createSocketIOConnectionHandler } from '../src/adapters/socket_io/connection';
import { createSocketIOEventEmitter } from '../src/adapters/socket_io/event_emitter';
import { createGameContext } from '../src/features/game';
import createMemLiveGameRepository from '../src/features/game/services/live_repository';
import { createPlayerSessionService } from '../src/features/game/services/player_session_service';

// A raw client can send anything; the server must reject it without crashing.
describe('malformed client requests', () => {
    let io: Server;
    let client: ClientSocket;

    beforeEach(async () => {
        const http = createServer();
        io = new Server(http);
        const namespace = io.of('/api');
        const context = createGameContext('prod', createSocketIOEventEmitter(namespace), {
            liveGameRepository: createMemLiveGameRepository(),
            gameRepository: { saveGameData: vi.fn().mockResolvedValue(undefined), getGameData: vi.fn() },
            conjugationRaceRepository: { saveGameData: vi.fn().mockResolvedValue(undefined), getGameHistory: vi.fn(), getPlayerVerbResponses: vi.fn() },
        });
        namespace.on('connection', createSocketIOConnectionHandler(context, createPlayerSessionService(randomUUID)));
        await new Promise<void>(resolve => http.listen(0, '127.0.0.1', resolve));
        client = connectClient(`http://127.0.0.1:${(http.address() as AddressInfo).port}/api`);
        await new Promise<void>(resolve => client.once('session:ready', () => resolve()));
    });

    afterEach(async () => {
        client.disconnect();
        await new Promise<void>(resolve => io.close(() => resolve()));
    });

    const request = (event: string, ...args: unknown[]) =>
        client.timeout(2000).emitWithAck(event, ...args) as Promise<{ success: boolean; message: string }>;

    it.each([
        ['game:joinGame', []],
        ['game:joinGame', [null]],
        ['game:joinGame', [{ gameCode: 42 }]],
        ['game:getStatus', ['ABC123']],
        ['game:createGame', [{ mode: 'conjugation-race' }]],
        ['game:createGame', [{ mode: 'conjugation-race', duration: { minutes: 'x', seconds: 0 }, tenses: ['PRESENT'], maxPlayers: 2 }]],
        ['game:createGame', [{ mode: 'conjugation-race', duration: { minutes: 1, seconds: 0 }, tenses: 'PRESENT', maxPlayers: 2 }]],
        ['game:conjugationRace:submitAnswer', [{ answer: 'suis' }]],
    ])('rejects %s with arguments %j', async (event, args) => {
        await expect(request(event, ...args)).resolves.toMatchObject({ success: false });
        // The connection and server survive and keep answering valid requests.
        await expect(request('game:getStatus', { gameCode: 'NOPE00' })).resolves.toMatchObject({ success: false });
        expect(client.connected).toBe(true);
    });
});
