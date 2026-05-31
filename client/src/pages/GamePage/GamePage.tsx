import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import LoadingPage from "../LoadingPage/LoadingPage";
import GameLobby from "./GameLobby/GameLobby";
import { LobbyPlayer, Player } from "@verbatim/shared/player";
import useGameContext from "../../hooks/useGameContext.hook";
import { GameState } from "@verbatim/shared/game";
import ConjugationRaceGame from "./ConjugationRaceGame/ConjugationRaceGame";
import { Verb } from "@verbatim/shared/conjugation_race";

const GamePage = () => {
    const { gameCode: gameCodeParam } = useParams();

    const [players, setPlayers] = useState<Player[]>([]);

    const [gameState, setGameState] = useState<GameState>('waiting');
    const [gameCounter, setGameCounter] = useState(10);
    const [firstVerb, setFirstVerb] = useState<Verb>();
    const [gameContext, isGameLoading] = useGameContext(gameCodeParam || '');
    const globalIO = useMemo(() => gameContext?.getIO().getGlobalIO(), [gameContext]);
    const lobbyIO = useMemo(() => gameContext?.getIO().getLobbyIO(), [gameContext]);
    const conjugationRaceIO = useMemo(() => gameContext?.getIO().getActiveIO().getConjugationRaceIO(), [gameContext]);

    useEffect(() => {
        if (gameContext) {
            setPlayers(gameContext.getInitialGameData().initialPlayers);
        }
    }, [gameContext]);

    const setPlayerReady = useCallback((playerId: string) => setPlayers(prevPlayers => prevPlayers.map(p => p.id === playerId ? { ...p, ready: true } : p)), []);

    // listen to game state changes
    useEffect(() => {
        if (globalIO && conjugationRaceIO) {
            globalIO.onPlayerJoin((player: Player) => setPlayers(prevPlayers => prevPlayers.concat([player])));
            globalIO.onPlayerQuit((player: Player) => setPlayers(prevPlayers => prevPlayers.filter(p => p.id !== player.id)));
            globalIO.onGameStateChange((newState: GameState) => setGameState(newState));
            globalIO.onCounterChange((newCounterValue: number) => setGameCounter(newCounterValue));
            globalIO.onGameDestroy(() => setGameState('ending'));
            conjugationRaceIO.onGameStart((firstVerb: Verb) => setFirstVerb(firstVerb));
        }

        return () => {
            globalIO?.unlisten();
            conjugationRaceIO?.unlisten();
        }
    }, [globalIO, conjugationRaceIO]);

    const renderGamePage = () => {
        if (!gameCodeParam)
            return <Navigate to="/" />;
    
        if (!gameContext)
            return isGameLoading ? <LoadingPage /> : <Navigate to="/" />;

        const getGamePage = () => {
            switch (gameContext.getInitialGameData().settings.mode) {
                case 'conjugation-race':
                    if (!conjugationRaceIO) return <LoadingPage />;

                    return <ConjugationRaceGame
                        players={players}
                        playerId={gameContext.getInitialGameData().playerId}
                        io={conjugationRaceIO}
                        gameState={gameState}
                        gameCounter={gameCounter}
                        gameSettings={gameContext.getInitialGameData().settings}
                        firstVerb={firstVerb}
                    />;
                default:
                    return <></>;
            }
        }

        switch (gameState) {
            case 'waiting':
            case 'starting':
                return <GameLobby
                    gameSettings={gameContext.getInitialGameData().settings}
                    gameState={gameState}
                    gameCode={gameCodeParam}
                    players={players as LobbyPlayer[]}
                    playerId={gameContext.getInitialGameData().playerId}
                    setPlayerReady={setPlayerReady}
                    timeToStart={gameCounter}
                    io={lobbyIO!}
                />;
            case 'active':
            case 'ending':
                return getGamePage();
            default:
                return <Navigate to="/" />;
        }
    };

    return renderGamePage();
};

export default GamePage;
