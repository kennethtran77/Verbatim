import { Navigate, useParams } from "react-router-dom";
import LoadingPage from "../LoadingPage/LoadingPage";
import GameLobby from "./GameLobby/GameLobby";
import useGameSession, { useGameView } from "../../hooks/useGameSession.hook";
import ConjugationRaceGame from "./ConjugationRaceGame/ConjugationRaceGame";
import { GameSession } from '../../api/game';
import Page from '../../components/Page/Page';
import Card from '../../components/Card/Card';
import Stack from '../../components/Stack/Stack';
import PageHeading from '../../components/PageHeading/PageHeading';
import Button from '../../components/Button/Button';

const GamePage = () => {
    const { gameCode: gameCodeParam } = useParams();
    const [session, isGameLoading, connection, error] = useGameSession(gameCodeParam || '');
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
    if (isGameLoading || !session) return <LoadingPage />;
    // A new session (after a reconnect) starts with fresh component state.
    return <ConnectedGame key={session.id} session={session} gameCode={gameCodeParam} />;
};

const ConnectedGame = ({ session, gameCode }: { session: GameSession; gameCode: string }) => {
    const view = useGameView(session);

    switch (view.state) {
        case 'waiting':
        case 'starting':
            return <GameLobby
                gameSettings={view.settings}
                gameState={view.state}
                gameCode={gameCode}
                players={view.players}
                playerId={view.playerId}
                timeToStart={view.counter}
                onReady={session.setReady}
            />;
        case 'active':
        case 'ending':
            switch (view.settings.mode) {
                case 'conjugation-race':
                    return <ConjugationRaceGame
                        playerId={view.playerId}
                        players={view.players}
                        gameState={view.state}
                        gameCounter={view.counter}
                        gameSettings={view.settings}
                        race={view.conjugationRace}
                        onSubmitAnswer={session.submitAnswer}
                    />;
                default:
                    return <></>;
            }
        default:
            return <Navigate to="/" />;
    }
};

export default GamePage;
