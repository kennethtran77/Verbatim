import { useCallback, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import VideogameAssetIcon from '@mui/icons-material/VideogameAsset';
import AssignmentIcon from '@mui/icons-material/Assignment';
import GroupIcon from '@mui/icons-material/Group';
import ScheduleIcon from '@mui/icons-material/Schedule';
import MenuBookIcon from '@mui/icons-material/MenuBook';

import Button from "../../components/Button/Button";
import Card from "../../components/Card/Card";
import FormField from "../../components/FormField/FormField";
import TopBar from "../../components/TopBar/TopBar";
import Modal from "../../components/Modal/Modal";
import Page from "../../components/Page/Page";
import NumberStepper from "../../components/NumberStepper/NumberStepper";
import SegmentedControl, { SegmentedControlOption } from "../../components/SegmentedControl/SegmentedControl";
import SectionHeader from "../../components/SectionHeader/SectionHeader";
import SummaryRow from "../../components/SummaryRow/SummaryRow";
import Stack from "../../components/Stack/Stack";
import Cluster from "../../components/Cluster/Cluster";
import Sidebar from "../../components/Sidebar/Sidebar";
import Columns from "../../components/Columns/Columns";
import ConjugationRaceForm, { Tenses } from "./ConjugationRaceForm/ConjugationRaceForm";
import ModePreview from "../GamePage/ModePreview";

import Response from "@verbatim/shared/response";
import { Duration } from "@verbatim/shared/game";
import { useServices } from "../../contexts/services";
import { tenseNames, TenseValue } from "../../models/tenses";
import { GameModeMeta, gameModeMetas, getGameModeMeta } from "../../models/gamemodes";
import { formatDurationLong, formatDurationShort } from "../../utils/formatDuration";

import styles from './CreateGame.module.css';

const DURATION_PRESETS: SegmentedControlOption<Duration>[] = [
  { label: '30s', value: { minutes: 0, seconds: 30 } },
  { label: '1m', value: { minutes: 1, seconds: 0 } },
  { label: '1m 30s', value: { minutes: 1, seconds: 30 } },
  { label: '2m', value: { minutes: 2, seconds: 0 } },
  { label: '5m', value: { minutes: 5, seconds: 0 } },
];

const durationsEqual = (a: Duration, b: Duration) => a.minutes === b.minutes && a.seconds === b.seconds;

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

const CreateGameForm = ({ meta }: { meta: GameModeMeta }) => {
  const { getApi } = useServices();
  const navigate = useNavigate();

  const [modalMessage, setModalMessage] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(30);
  const [gametime, setGametime] = useState<Duration>({ minutes: 1, seconds: 30 });
  const [tenses, setTenses] = useState<Tenses>(
    tenseNames.reduce((prev: Tenses, curr: TenseValue) => ({ ...prev, [curr]: false, PRESENT: true }), {} as Tenses)
  );

  const handleToggleTense = useCallback((currentTense: TenseValue) => setTenses((prev: Tenses) => {
    if (prev[currentTense] && Object.keys(prev).every((tense) => tense === currentTense || !prev[tense as TenseValue])) {
      setModalMessage('You must have at least one tense selected.');
      return prev;
    }
    return { ...prev, [currentTense]: !prev[currentTense] };
  }), []);

  const handleCreateGame = useCallback(async () => {
    const res: Response<string> = await getApi().createGame(
      meta.value,
      gametime,
      Object.keys(tenses).filter(tense => tenses[tense as TenseValue]),
      maxPlayers,
    );
    if (!res.success) {
      setModalMessage(res.message);
    } else {
      navigate(`/game/${res.data}`);
    }
  }, [meta.value, gametime, tenses, getApi, navigate, maxPlayers]);

  const selectedTenseCount = useMemo(() => Object.values(tenses).filter(Boolean).length, [tenses]);

  const renderGamemodeFields = () => {
    switch (meta.value) {
      case "conjugation-race":
        return <ConjugationRaceForm tenses={tenses} handleToggleTense={handleToggleTense} />;
      default:
        return null;
    }
  };

  const durationCaption = (
    <>
      <ScheduleIcon fontSize="small" />
      <span>{formatDurationLong(gametime)}</span>
    </>
  );

  return (
    <Page>
      <Modal active={Boolean(modalMessage.length)} onClose={() => setModalMessage('')}>{modalMessage}</Modal>

      <Stack gap={28}>
        <TopBar />

        <Card as="section" padding={0}>
          <div className={styles.preview} aria-hidden="true">
            <ModePreview mode={meta.value} />
          </div>
          <div className={styles.modeIntro}>
            <div className={styles.modeText}>
              <h1 className={styles.modeBar}>{meta.name}</h1>
              <p className={styles.description}>{meta.description}</p>
            </div>
            {gameModeMetas.length > 1 && <Link to="/#modes" className={styles.changeMode}>Change mode</Link>}
          </div>
        </Card>

        <Sidebar sideWidth="300px" contentMin="60%" gap={24}>
        <Card as="section" padding="28px 28px 32px">
          <Stack gap={22}>
            <SectionHeader icon={<VideogameAssetIcon />} title="Game Settings" />

            <Columns ratios={[1, 2]} gap={28} minWidth="180px">
              <FormField label="Max Players">
                <NumberStepper value={maxPlayers} onChange={setMaxPlayers} min={2} max={30} aria-label="Max Players" />
              </FormField>
              <FormField label="Game Duration" caption={durationCaption}>
                <SegmentedControl<Duration>
                  options={DURATION_PRESETS}
                  value={gametime}
                  onChange={setGametime}
                  isEqual={durationsEqual}
                  aria-label="Game Duration"
                />
              </FormField>
            </Columns>

            {renderGamemodeFields()}
          </Stack>
        </Card>

        <Card as="aside" padding="28px 28px 32px">
          <Stack gap={8}>
            <SectionHeader icon={<AssignmentIcon />} title="Game Summary" />
            <Stack gap={0}>
              <SummaryRow icon={<VideogameAssetIcon />} value={meta.name} label="Game Mode" />
              <SummaryRow icon={<GroupIcon />} value={maxPlayers} label="Max Players" />
              <SummaryRow icon={<ScheduleIcon />} value={formatDurationShort(gametime)} label="Game Duration" />
              <SummaryRow
                icon={<MenuBookIcon />}
                value={`${selectedTenseCount} ${selectedTenseCount === 1 ? 'tense' : 'tenses'}`}
                label="Selected"
              />
            </Stack>
          </Stack>
        </Card>
      </Sidebar>

        <Cluster justify="center" gap={16}>
          <Button text="Back" icon={<ArrowBackIcon />} link="/" type="clear" />
          <Button text="Create Game" type="purple" onClick={handleCreateGame} icon={<RocketLaunchIcon />} />
        </Cluster>
      </Stack>
    </Page>
  );
};

export default CreateGame;
