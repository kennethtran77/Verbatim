import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useServices } from "../contexts/services";

/** Checks that a game is still open before entering it; keeps the reason when it is not. */
const useJoinByCode = () => {
  const { getApi } = useServices();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const join = useCallback(async (gameCode: string) => {
    if (!gameCode) return;
    const res = await getApi().getGameStatus(gameCode);
    if (res.data !== 'waiting') {
      setError(res.message);
    } else {
      navigate(`/game/${gameCode}`);
    }
  }, [getApi, navigate]);

  const clearError = useCallback(() => setError(''), []);

  return { join, error, clearError };
};

export default useJoinByCode;
