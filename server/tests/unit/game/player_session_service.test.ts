import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPlayerSessionService, RECONNECT_GRACE_MS } from '../../../src/features/game/services/player_session_service';

describe('player session grace period', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());
    const setup = () => {
        let id = 0;
        return createPlayerSessionService(() => `secret-${++id}`);
    };

    it('retains identity until the full grace period, then expires exactly once', () => {
        const sessions = setup();
        const session = sessions.connect(undefined, 'socket-1');
        const expire = vi.fn();
        sessions.disconnect(session.token, 'socket-1', expire);
        sessions.disconnect(session.token, 'socket-1', expire);
        vi.advanceTimersByTime(RECONNECT_GRACE_MS - 1);
        expect(expire).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(expire).toHaveBeenCalledExactlyOnceWith(session.playerId);
        expect(sessions.connect(session.token, 'socket-2').playerId).not.toBe(session.playerId);
    });

    it('cancels removal on reconnect and gives a subsequent disconnect a fresh grace period', () => {
        const sessions = setup();
        const session = sessions.connect(undefined, 'socket-1');
        const expire = vi.fn();
        sessions.disconnect(session.token, 'socket-1', expire);
        vi.advanceTimersByTime(RECONNECT_GRACE_MS - 1);
        expect(sessions.connect(session.token, 'socket-2').playerId).toBe(session.playerId);
        vi.advanceTimersByTime(RECONNECT_GRACE_MS);
        expect(expire).not.toHaveBeenCalled();
        sessions.disconnect(session.token, 'socket-2', expire);
        vi.advanceTimersByTime(RECONNECT_GRACE_MS);
        expect(expire).toHaveBeenCalledExactlyOnceWith(session.playerId);
    });

    it('ignores a late disconnect from the transport replaced by a refreshed tab', () => {
        const sessions = setup();
        const session = sessions.connect(undefined, 'socket-1');
        sessions.connect(session.token, 'socket-2');
        const expire = vi.fn();
        sessions.disconnect(session.token, 'socket-1', expire);
        vi.advanceTimersByTime(RECONNECT_GRACE_MS * 2);
        expect(expire).not.toHaveBeenCalled();
    });

    it('does not accept public player IDs or unknown credentials as resume tokens', () => {
        const sessions = setup();
        const session = sessions.connect(undefined, 'socket-1');
        expect(sessions.connect(session.playerId, 'socket-2').playerId).not.toBe(session.playerId);
        expect(sessions.connect({ token: session.token }, 'socket-3').playerId).not.toBe(session.playerId);
    });
});
