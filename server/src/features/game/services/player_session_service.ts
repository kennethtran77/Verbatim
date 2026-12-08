export const RECONNECT_GRACE_MS = 30_000;

/** A connection's session: who the player is, and the token that lets them reconnect as that player. */
export interface PlayerSession {
  /** A private bearer credential; the client presents it to reconnect as the same player. */
  token: string;
  playerId: string;
  /** The connection this player had before, if this one resumes an existing session. */
  previousConnectionId?: string;
}

/** Keeps a player's identity across connections, so a dropped tab or a reload is the same player. */
export interface PlayerSessionService {
  /** Resumes the session for a known token, or starts a new player's session. */
  connect(token: unknown, connectionId: string): PlayerSession;
  /**
   * Starts the reconnect grace period for this connection. If the player has not reconnected when
   * it ends, the session is forgotten and `expire` is called with their ID.
   */
  disconnect(token: string, connectionId: string, expire: (playerId: string) => void): void;
}

interface StoredSession {
  playerId: string;
  connectionId: string;
  timer?: ReturnType<typeof setTimeout>;
}

export const createPlayerSessionService = (
  generateSecret: () => string,
  graceMs = RECONNECT_GRACE_MS,
): PlayerSessionService => {
  const sessions = new Map<string, StoredSession>();

  return {
    connect(token, connectionId) {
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
      return { token: newToken, playerId };
    },
    disconnect(token, connectionId, expire) {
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
