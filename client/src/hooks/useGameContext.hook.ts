import { useState, useEffect } from "react";
import { useServices } from "../contexts/services";
import { GameContext } from "../api/game";
import { ConnectionState } from '../api/event_handler';

const useGameContext = (gameCode: string): [GameContext | null, boolean, ConnectionState, string] => {
    const { getApi } = useServices();
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [gameContext, setGameContext] = useState<GameContext | null>(null);
    const [connection, setConnection] = useState<ConnectionState>('connecting');
    const [error, setError] = useState('');

    // get the game context from the server
    useEffect(() => {
        let generation = 0;
        setGameContext(null);
        setError('');
        setIsLoading(true);
        const unsubscribe = getApi().onConnectionChange(async state => {
            const request = ++generation;
            setConnection(state);
            if (state !== 'connected' || !gameCode) return;
            setIsLoading(true);
            const res = await getApi().joinGame(gameCode);
            if (request !== generation) return;
            setGameContext(res.data ?? null);
            setError(res.data ? '' : res.message);
            setIsLoading(false);
        });
        return () => { ++generation; unsubscribe(); };
    }, [gameCode, getApi]);

    return [gameContext, isLoading, connection, error];
}

export default useGameContext;
