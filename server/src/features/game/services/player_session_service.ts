export const RECONNECT_GRACE_MS = 30_000;

interface Session {
    playerId: string;
    connectionId: string;
    timer?: ReturnType<typeof setTimeout>;
}

/** Retains player identity across transports; tokens are private bearer credentials. */
export const createPlayerSessionService = (
    generateSecret: () => string,
    graceMs = RECONNECT_GRACE_MS,
) => {
    const sessions = new Map<string, Session>();

    return {
        connect(token: unknown, connectionId: string) {
            const existing = typeof token === 'string' ? sessions.get(token) : undefined;
            if (existing) {
                clearTimeout(existing.timer);
                existing.timer = undefined;
                const previousConnectionId = existing.connectionId;
                existing.connectionId = connectionId;
                return { token: token as string, playerId: existing.playerId, previousConnectionId };
            }
            const newToken = generateSecret();
            const playerId = generateSecret();
            sessions.set(newToken, { playerId, connectionId });
            return { token: newToken, playerId, previousConnectionId: undefined };
        },
        disconnect(token: string, connectionId: string, expire: (playerId: string) => void) {
            const session = sessions.get(token);
            if (!session || session.connectionId !== connectionId || session.timer) return;
            session.timer = setTimeout(() => {
                if (sessions.get(token) !== session || session.connectionId !== connectionId) return;
                sessions.delete(token);
                expire(session.playerId);
            }, graceMs);
            session.timer.unref?.();
        },
    };
};
