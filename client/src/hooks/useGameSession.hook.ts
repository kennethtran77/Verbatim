import { useState, useEffect, useSyncExternalStore } from "react";
import { useServices } from "../contexts/services";
import { GameSession } from "../api/game";
import { GameView } from "../api/game_store";
import { ConnectionState } from '../api/event_handler';

/** Joins a game on every (re)connection and closes the previous session when it is replaced. */
const useGameSession = (gameCode: string): [GameSession | null, boolean, ConnectionState, string] => {
    const { getApi } = useServices();
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [session, setSession] = useState<GameSession | null>(null);
    const [connection, setConnection] = useState<ConnectionState>('connecting');
    const [error, setError] = useState('');

    useEffect(() => {
        let generation = 0;
        let current: GameSession | null = null;
        const replace = (next: GameSession | null) => {
            current?.close();
            current = next;
            setSession(next);
        };
        setError('');
        setIsLoading(true);
        const unsubscribe = getApi().onConnectionChange(async state => {
            const request = ++generation;
            setConnection(state);
            if (state !== 'connected' || !gameCode) {
                replace(null);
                return;
            }
            setIsLoading(true);
            const res = await getApi().joinGame(gameCode);
            if (request !== generation) {
                res.data?.close();
                return;
            }
            replace(res.data ?? null);
            setError(res.data ? '' : res.message);
            setIsLoading(false);
        });
        return () => {
            ++generation;
            unsubscribe();
            current?.close();
        };
    }, [gameCode, getApi]);

    return [session, isLoading, connection, error];
};

/** Subscribes a component to a session's game view. */
export const useGameView = (session: GameSession): GameView =>
    useSyncExternalStore(session.store.subscribe, session.store.getState);

export default useGameSession;
