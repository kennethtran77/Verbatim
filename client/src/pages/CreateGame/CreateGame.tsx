import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import DownloadIcon from '@mui/icons-material/Download';
import VideogameAssetIcon from '@mui/icons-material/VideogameAsset';
import AssignmentIcon from '@mui/icons-material/Assignment';
import GroupIcon from '@mui/icons-material/Group';
import ScheduleIcon from '@mui/icons-material/Schedule';
import MenuBookIcon from '@mui/icons-material/MenuBook';

import Button from "../../components/Button/Button";
import Card from "../../components/Card/Card";
import FormField from "../../components/FormField/FormField";
import TopBar from "../../components/TopBar/TopBar";
import TopBarBadge from "../../components/TopBarBadge/TopBarBadge";
import Modal from "../../components/Modal/Modal";
import Page from "../../components/Page/Page";
import PageHeading from "../../components/PageHeading/PageHeading";
import NumberStepper from "../../components/NumberStepper/NumberStepper";
import SegmentedControl, { SegmentedControlOption } from "../../components/SegmentedControl/SegmentedControl";
import SectionHeader from "../../components/SectionHeader/SectionHeader";
import SummaryRow from "../../components/SummaryRow/SummaryRow";
import Stack from "../../components/Stack/Stack";
import Cluster from "../../components/Cluster/Cluster";
import Sidebar from "../../components/Sidebar/Sidebar";
import Grid from "../../components/Grid/Grid";
import Columns from "../../components/Columns/Columns";
import ConjugationRaceForm, { Tenses } from "./ConjugationRaceForm/ConjugationRaceForm";
import GameModeCard from "./GameModeCard/GameModeCard";

import Response from "@verbatim/shared/response";
import { Duration, GameMode } from "@verbatim/shared/game";
import { useServices } from "../../contexts/services";
import { tenseNames, TenseValue } from "../../models/tenses";
import { gameModeMetas, getGameModeName } from "../../models/gamemodes";
import { formatDurationLong, formatDurationShort } from "../../utils/formatDuration";

const DURATION_PRESETS: SegmentedControlOption<Duration>[] = [
    { label: '30s', value: { minutes: 0, seconds: 30 } },
    { label: '1m', value: { minutes: 1, seconds: 0 } },
    { label: '1m 30s', value: { minutes: 1, seconds: 30 } },
    { label: '2m', value: { minutes: 2, seconds: 0 } },
    { label: '5m', value: { minutes: 5, seconds: 0 } },
];

const durationsEqual = (a: Duration, b: Duration) => a.minutes === b.minutes && a.seconds === b.seconds;

const CreateGame = () => {
    const { getApi } = useServices();
    const navigate = useNavigate();

    const [modalMessage, setModalMessage] = useState('');
    const [maxPlayers, setMaxPlayers] = useState(30);
    const [gamemode, setGamemode] = useState<GameMode>(gameModeMetas[0].value);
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
            gamemode,
            gametime,
            Object.keys(tenses).filter(tense => tenses[tense as TenseValue]),
            maxPlayers,
        );
        if (!res.success) {
            setModalMessage(res.message);
        } else {
            navigate(`/game/${res.data}`);
        }
    }, [gamemode, gametime, tenses, getApi, navigate, maxPlayers]);

    const selectedTenseCount = useMemo(() => Object.values(tenses).filter(Boolean).length, [tenses]);

    const renderGamemodeFields = () => {
        switch (gamemode) {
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

            <TopBar right={<TopBarBadge icon={<DownloadIcon fontSize="small" />} label="Game Lobby" />} />

            <Stack gap={28}>
                <PageHeading
                    title="Create Game"
                    subtitle="Set up your game and invite players to join."
                />

                <Sidebar sideWidth="300px" contentMin="60%" gap={24}>
                <Card as="section" padding="28px 28px 32px">
                    <Stack gap={22}>
                        <SectionHeader icon={<VideogameAssetIcon />} title="Game Settings" />

                        <FormField label="Game Mode">
                            <Grid min="260px" gap={12} role="radiogroup" aria-label="Game Mode">
                                {gameModeMetas.map((meta) => (
                                    <GameModeCard
                                        key={meta.value}
                                        meta={meta}
                                        selected={gamemode === meta.value}
                                        onClick={() => setGamemode(meta.value)}
                                    />
                                ))}
                            </Grid>
                        </FormField>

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
                            <SummaryRow icon={<VideogameAssetIcon />} value={getGameModeName(gamemode)} label="Game Mode" />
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
                    <Button text="Create Game" type="yellow" onClick={handleCreateGame} icon={<RocketLaunchIcon />} />
                </Cluster>
            </Stack>
        </Page>
    );
};

export default CreateGame;
