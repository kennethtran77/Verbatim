import { useEffect, useRef } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import './App.css';
import Background from './components/Background/Background';
import { useServices } from './contexts/services';
import CreateGame from './pages/CreateGame/CreateGame';
import GamePage from './pages/GamePage/GamePage';
import Home from './pages/Home/Home';
import JoinGame from './pages/JoinGame/JoinGame';

function App() {
    const { getApi } = useServices();
    const location = useLocation();
    const navigate = useNavigate();
    const navigateRef = useRef(navigate);
    navigateRef.current = navigate;
    const currentPath = useRef(location.pathname);
    currentPath.current = location.pathname;
    const previousPath = useRef(location.pathname);

    useEffect(() => {
        let checked = false;
        let active = true;
        const unsubscribe = getApi().onConnectionChange(async state => {
            if (state !== 'connected' || checked) return;
            checked = true;
            const path = currentPath.current;
            if (path !== '/') return;
            const response = await getApi().getPlayer();
            if (active && currentPath.current === path && response.data) {
                navigateRef.current(`/game/${response.data.gameCode}`, { replace: true });
            }
        });
        return () => { active = false; unsubscribe(); };
    }, [getApi]);

    useEffect(() => {
        // detect route changes
        if (previousPath.current.startsWith('/game/') && !location.pathname.startsWith('/game/')) {
            getApi().leaveGame();
        }
        previousPath.current = location.pathname;
    }, [location, getApi])

    return (
        <Background>
            <Routes>
                <Route path='/create' element={<CreateGame />} />
                <Route path='/join' element={<JoinGame />} />
                <Route path='/join/:gameCode' element={<JoinGame />} />
                <Route path='/game/:gameCode' element={<GamePage />} />
                <Route path='*' element={<Home />} />
            </Routes>
        </Background>
    );
}

export default App;
