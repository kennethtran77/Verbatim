import { EventEmitter } from 'events';
import { describe, expect, it, vi } from 'vitest';
import { Socket } from 'socket.io';
import { createSocketIOEventListener } from '../../../src/adapters/socket_io/event_listener';

const createFakeSocket = () => Object.assign(new EventEmitter(), { connected: true }) as unknown as Socket;
const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

describe('Socket.IO event listener adapter', () => {
    it('acknowledges a failure instead of throwing when a handler throws', () => {
        const socket = createFakeSocket();
        createSocketIOEventListener(socket, 'player', logger).listen('game:setReady', () => {
            throw new Error('boom');
        });
        const ack = vi.fn();
        expect(() => (socket as unknown as EventEmitter).emit('game:setReady', null, ack)).not.toThrow();
        expect(ack).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
        expect(logger.error).toHaveBeenCalled();
    });

    it('finds the acknowledgement when a client omits the payload', () => {
        const socket = createFakeSocket();
        const handler = vi.fn(() => ({ success: true, message: 'ok' }));
        createSocketIOEventListener(socket, 'player', logger).listen('game:setReady', handler);
        const ack = vi.fn();
        (socket as unknown as EventEmitter).emit('game:setReady', ack);
        expect(handler).toHaveBeenCalledWith('player', undefined);
        expect(ack).toHaveBeenCalledWith({ success: true, message: 'ok' });
    });
});
