import { ReactNode, useCallback, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";

import TopBar from "../../components/TopBar/TopBar";
import Modal from "../../components/Modal/Modal";
import Page from "../../components/Page/Page";
import Stack from "../../components/Stack/Stack";
import ConjugationRaceSetup from "./ConjugationRaceSetup/ConjugationRaceSetup";

import Response from "@verbatim/shared/response";
import { useServices } from "../../contexts/services";
import { GameModeMeta, gameModeMetas, getGameModeMeta } from "../../models/gamemodes";
import { GameSetup, GameSetupSettings } from "./game_setup";

import styles from './CreateGame.module.css';

/** `/create/:mode` sets up a game of that mode. `/create` alone goes to the only mode, or to the mode list. */
const CreateGame = () => {
  const { mode } = useParams();
  if (!mode) {
    const only = gameModeMetas.length === 1 ? gameModeMetas[0] : undefined;
    return <Navigate replace to={only ? `/create/${only.value}` : '/#modes'} />;
  }
  const meta = getGameModeMeta(mode);
  if (!meta) return <Navigate replace to="/#modes" />;
  // Keyed by mode, so moving to another mode starts its settings fresh.
  return <CreateGameForm key={meta.value} meta={meta} />;
};

/** Each mode's setup, in its own theme. Add a case here for a new mode. */
const renderSetup = (meta: GameModeMeta, setup: GameSetup): ReactNode => {
  switch (meta.value) {
    case 'conjugation-race':
      return <ConjugationRaceSetup {...setup} />;
    default:
      return null;
  }
};

/** The shell's part of a create page: the top bar, the request and its errors. The mode draws the rest. */
const CreateGameForm = ({ meta }: { meta: GameModeMeta }) => {
  const { getApi } = useServices();
  const navigate = useNavigate();
  const [modalMessage, setModalMessage] = useState('');

  const handleCreate = useCallback(async ({ duration, tenses, maxPlayers }: GameSetupSettings) => {
    const res: Response<string> = await getApi().createGame(meta.value, duration, tenses, maxPlayers);
    if (!res.success) {
      setModalMessage(res.message);
    } else {
      navigate(`/game/${res.data}`);
    }
  }, [meta.value, getApi, navigate]);

  return (
    <Page maxWidth={1184} padding="24px 32px 64px">
      <Modal active={Boolean(modalMessage.length)} onClose={() => setModalMessage('')}>{modalMessage}</Modal>

      <Stack gap={36}>
        <TopBar right={<Link to="/#modes" className={styles.allModes}>← All modes</Link>} />
        {renderSetup(meta, { name: meta.name, description: meta.description, onCreate: handleCreate })}
      </Stack>
    </Page>
  );
};

export default CreateGame;
