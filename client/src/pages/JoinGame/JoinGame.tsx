import { SyntheticEvent, useCallback, useState } from "react";
import { Navigate, useParams } from "react-router-dom";

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import PlayForWorkIcon from '@mui/icons-material/PlayForWork';

import Button from "../../components/Button/Button";
import Cluster from "../../components/Cluster/Cluster";
import FormField from "../../components/FormField/FormField";
import GameCodeInput from "../../components/GameCodeInput/GameCodeInput";
import Modal from "../../components/Modal/Modal";
import Page from "../../components/Page/Page";
import PageHeading from "../../components/PageHeading/PageHeading";
import Stack from "../../components/Stack/Stack";
import TopBar from "../../components/TopBar/TopBar";

import { GAME_CODE_LENGTH } from "@verbatim/shared/game";
import useJoinByCode from "../../hooks/useJoinByCode.hook";

import styles from './JoinGame.module.css';

const JoinGame = () => {
  const { gameCode: invitationCode } = useParams();
  const { join, error, clearError } = useJoinByCode();

  const [gameCode, setGameCode] = useState('');

  const handleEnter = useCallback(() => join(gameCode), [join, gameCode]);

  const handleSubmitForm = useCallback((e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    handleEnter();
  }, [handleEnter]);

  const canSubmit = gameCode.length === GAME_CODE_LENGTH;

  if (invitationCode) return <Navigate to={`/game/${encodeURIComponent(invitationCode)}`} replace />;

  return (
    <Page maxWidth={720} padding="20px 48px 32px">
      <Modal
        title="Failed to join game..."
        active={Boolean(error)}
        onClose={clearError}
      >
        {error}
      </Modal>

      <TopBar />

      <Stack gap={28} className={styles.headingSpacer}>
        <PageHeading
          icon={<PlayForWorkIcon />}
          title="Join Game"
          subtitle="Enter the game code shared by your host."
        />

        <form className={styles.card} onSubmit={handleSubmitForm}>
          <FormField
            label="GAME CODE"
            variant="caps"
            align="center"
            hint="The host can find this code in their lobby."
          >
            <GameCodeInput
              length={GAME_CODE_LENGTH}
              value={gameCode}
              onChange={setGameCode}
              onComplete={join}
              autoFocus
            />
          </FormField>
        </form>

        <Cluster justify="center" gap={16}>
          <Button text="Back" icon={<ArrowBackIcon />} link="/" type="clear" />
          <Button
            text="Enter Game"
            type="purple"
            onClick={handleEnter}
            icon={<ArrowForwardIcon />}
            disabled={!canSubmit}
          />
        </Cluster>
      </Stack>
    </Page>
  );
};

export default JoinGame;
