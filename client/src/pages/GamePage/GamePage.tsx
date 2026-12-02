import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import LoadingPage from "../LoadingPage/LoadingPage";
import GameLobby from "./GameLobby/GameLobby";
import { LobbyPlayer, Player } from "@verbatim/shared/player";
import useGameContext from "../../hooks/useGameContext.hook";
import { GameState } from "@verbatim/shared/game";
import ConjugationRaceGame from "./ConjugationRaceGame/ConjugationRaceGame";
import { Verb } from "@verbatim/shared/conjugation_race";
import { GameContext } from '../../api/game';
import Page from '../../components/Page/Page';
import Card from '../../components/Card/Card';
import Stack from '../../components/Stack/Stack';
import PageHeading from '../../components/PageHeading/PageHeading';
import Button from '../../components/Button/Button';

const GamePage = () => {
    const { gameCode: gameCodeParam } = useParams();
    const [gameContext, isGameLoading, connection, error] = useGameContext(gameCodeParam || '');
    if (!gameCodeParam) return <Navigate to="/" />;
    if (connection !== 'connected' || error) {
        const unavailable = connection === 'unavailable';
        return <Page maxWidth={720}>
            <Card padding={28}>
                <Stack gap={20}>
                    <div role="status" aria-live="polite">
                        <PageHeading
                            title={error ? 'Unable to resume game' : unavailable ? 'Connection closed' : connection === 'connecting' ? 'Connecting…' : 'Reconnecting…'}
                            subtitle={error || (unavailable
                                ? 'Your session may be open in another tab. Reload this page to reconnect here.'
                                : 'Trying to connect automatically. Your place is temporarily reserved, and the game clock keeps running.')}
                        />
                    </div>
                    <Button text="Back to home" link="/" />
                </Stack>
            </Card>
        </Page>;
    }
    if (isGameLoading || !gameContext) return <LoadingPage />;
    return <ConnectedGame gameContext={gameContext} gameCode={gameCodeParam} />;
};

const ConnectedGame = ({ gameContext, gameCode }: { gameContext: GameContext; gameCode: string }) => {
    const initial = gameContext.getInitialGameData();

    const [players, setPlayers] = useState<Player[]>(initial.initialPlayers);

    const [gameState, setGameState] = useState<GameState>(initial.state);
    const [gameCounter, setGameCounter] = useState(initial.counter);
    const [firstVerb, setFirstVerb] = useState<Verb | undefined>(initial.conjugationRace?.currentVerb);
    const globalIO = useMemo(() => gameContext?.getIO().getGlobalIO(), [gameContext]);
    const lobbyIO = useMemo(() => gameContext?.getIO().getLobbyIO(), [gameContext]);
    const conjugationRaceIO = useMemo(() => gameContext?.getIO().getActiveIO().getConjugationRaceIO(), [gameContext]);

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
                        snapshot={initial.conjugationRace}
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
                    gameCode={gameCode}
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
