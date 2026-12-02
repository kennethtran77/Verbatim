import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ConnectionState } from '../../src/api/event_handler';
import type { EventTransport, ServerEvent } from '../../src/api/event_transport';
import { createGameEventHandler } from '../../src/api/game_event_handler';

const setup = (initialState: ConnectionState = 'connected') => {
    let state = initialState;
    const connectionListeners = new Set<(state: ConnectionState) => void>();
    const eventListeners = new Set<(event: ServerEvent) => void>();
    const send = vi.fn<EventTransport['send']>();
    const transport: EventTransport = {
        isReady: () => state === 'connected',
        send,
        onConnectionChange(listener) {
            connectionListeners.add(listener);
            listener(state);
            return () => { connectionListeners.delete(listener); };
        },
        onEvent(listener) {
            eventListeners.add(listener);
            return () => { eventListeners.delete(listener); };
        },
    };

    return {
        handler: createGameEventHandler(transport),
        send,
        changeConnection(next: ConnectionState) {
            state = next;
            connectionListeners.forEach(listener => listener(state));
        },
        receive(event: ServerEvent) {
            eventListeners.forEach(listener => listener(event));
        },
    };
};

describe('game event handling over an injected transport', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        vi.clearAllTimers();
        vi.useRealTimers();
    });

    it.each(['connecting', 'disconnected', 'unavailable'] as const)(
        'rejects offline answers while %s without sending them',
        async state => {
            const { handler, send } = setup(state);
            const result = await handler.emit('game:conjugationRace:submitAnswer', 'suis');
            expect(result.success).toBe(false);
            expect(send).not.toHaveBeenCalled();
        },
    );

    it('returns an acknowledgement and keeps it after the timeout deadline', async () => {
        const { handler, send } = setup();
        const request = handler.emit('game:getStatus', { gameCode: 'ABCDEF' });
        const response = { success: true, message: 'Found', data: 'waiting' as const };
        send.mock.calls[0][2](response);
        vi.advanceTimersByTime(5000);
        await expect(request).resolves.toEqual(response);
        expect(send.mock.calls[0].slice(0, 2)).toEqual(['game:getStatus', [{ gameCode: 'ABCDEF' }]]);
    });

    it('times out a join and ignores a late acknowledgement without enabling replay', async () => {
        const { handler, send, receive } = setup();
        const request = handler.emit('game:joinGame', { gameCode: 'ABCDEF' });
        vi.advanceTimersByTime(5000);
        await expect(request).resolves.toMatchObject({ success: false });

        send.mock.calls[0][2]({ success: true, message: 'Late join' });
        receive({ name: 'game:counterChange', args: [42] });
        const counter = vi.fn();
        handler.listen('game:counterChange', counter);
        expect(counter).not.toHaveBeenCalled();
    });

    it('settles outstanding requests on disconnect and accepts new requests after reconnecting', async () => {
        const { handler, send, changeConnection, receive } = setup();
        const first = handler.emit('game:getPlayer');
        const join = handler.emit('game:joinGame', { gameCode: 'ABCDEF' });
        changeConnection('disconnected');
        const results = await Promise.all([first, join]);
        expect(results.every(result => !result.success)).toBe(true);

        changeConnection('connected');
        send.mock.calls[1][2]({ success: true, message: 'Old join' });
        receive({ name: 'game:counterChange', args: [42] });
        const counter = vi.fn();
        handler.listen('game:counterChange', counter);
        expect(counter).not.toHaveBeenCalled();

        const next = handler.emit('game:getStatus', { gameCode: 'ABCDEF' });
        send.mock.calls[2][2]({ success: true, message: 'Found', data: 'waiting' });
        await expect(next).resolves.toMatchObject({ success: true, data: 'waiting' });
    });

    it('replays updates between a join acknowledgement and UI subscription exactly once', async () => {
        const { handler, send, receive } = setup();
        const join = handler.emit('game:joinGame', { gameCode: 'ABCDEF' });
        send.mock.calls[0][2]({ success: true, message: 'Joined' });
        // Deliberately deliver updates synchronously, before the join promise resumes React.
        receive({ name: 'game:counterChange', args: [42] });
        receive({ name: 'game:counterChange', args: [41] });
        await join;

        const counter = vi.fn();
        handler.listen('game:counterChange', counter);
        expect(counter.mock.calls).toEqual([[42], [41]]);

        handler.unlisten('game:counterChange');
        const replacement = vi.fn();
        handler.listen('game:counterChange', replacement);
        expect(replacement).not.toHaveBeenCalled();
        receive({ name: 'game:counterChange', args: [40] });
        expect(replacement).toHaveBeenCalledExactlyOnceWith(40);
        expect(counter).toHaveBeenCalledTimes(2);
    });

    it.each(['leave', 'disconnect'] as const)('discards obsolete updates on %s', async action => {
        const { handler, send, receive, changeConnection } = setup();
        const join = handler.emit('game:joinGame', { gameCode: 'ABCDEF' });
        send.mock.calls[0][2]({ success: true, message: 'Joined' });
        await join;
        receive({ name: 'game:counterChange', args: [42] });

        if (action === 'leave') {
            const leave = handler.emit('game:leaveGame');
            send.mock.calls[1][2]({ success: true, message: 'Left' });
            await leave;
        } else {
            changeConnection('disconnected');
            changeConnection('connected');
        }
        receive({ name: 'game:counterChange', args: [41] });
        const counter = vi.fn();
        handler.listen('game:counterChange', counter);
        expect(counter).not.toHaveBeenCalled();

        const resumed = handler.emit('game:joinGame', { gameCode: 'ABCDEF' });
        send.mock.calls.at(-1)![2]({ success: true, message: 'Resumed' });
        await resumed;
        receive({ name: 'game:counterChange', args: [40] });
        expect(counter).toHaveBeenCalledExactlyOnceWith(40);
    });

    it('replaces buffered updates when a newer join snapshot is received', async () => {
        const { handler, send, receive } = setup();
        const first = handler.emit('game:joinGame', { gameCode: 'ABCDEF' });
        send.mock.calls[0][2]({ success: true, message: 'Joined' });
        await first;
        receive({ name: 'game:counterChange', args: [43] });

        const second = handler.emit('game:joinGame', { gameCode: 'ABCDEF' });
        send.mock.calls[1][2]({ success: true, message: 'New snapshot' });
        await second;
        receive({ name: 'game:counterChange', args: [42] });
        const counter = vi.fn();
        handler.listen('game:counterChange', counter);
        expect(counter).toHaveBeenCalledExactlyOnceWith(42);
    });
});
