import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import VideogameAssetIcon from '@mui/icons-material/VideogameAsset';
import GroupIcon from '@mui/icons-material/Group';
import ScheduleIcon from '@mui/icons-material/Schedule';
import HomeIcon from '@mui/icons-material/Home';

import Button from "../../components/Button/Button";
import Card from "../../components/Card/Card";
import Cluster from "../../components/Cluster/Cluster";
import LeaderboardTable from "../../components/LeaderboardTable/LeaderboardTable";
import Page from "../../components/Page/Page";
import PageHeading from "../../components/PageHeading/PageHeading";
import Stack from "../../components/Stack/Stack";
import TopBar from "../../components/TopBar/TopBar";

import { LeaderboardValue } from "@verbatim/shared/conjugation_race";
import { GameSettings } from "@verbatim/shared/game";
import { getGameModeName } from "../../models/gamemodes";
import { formatDurationShort } from "../../utils/formatDuration";

import styles from './GameEndPage.module.css';

export interface GameEndPageProps {
    leaderboard: LeaderboardValue[];
    playerName: string;
    gameSettings: GameSettings;
    playerCount: number;
}

const GameEndPage = ({ leaderboard, playerName, gameSettings, playerCount }: GameEndPageProps) => {
    const modeDisplay = getGameModeName(gameSettings.mode);

    return (
        <Page maxWidth={880} padding="40px 48px 48px">
            <TopBar />
            <Stack gap={28}>
                <PageHeading
                    icon={<EmojiEventsIcon />}
                    title="Game Over"
                    subtitle="Great game! Here's how you ranked."
                    size="large"
                />

                <Stack gap={12}>
                    <Card padding={24} className={styles.summaryCard}>
                        <div className={styles.summaryCell}>
                            <div className={styles.summaryIcon}>
                                <VideogameAssetIcon />
                            </div>
                            <div className={`uppercase ${styles.summaryLabel}`}>Game Mode</div>
                            <div className={styles.summaryValue}>{modeDisplay}</div>
                        </div>
                        <div className={styles.summaryCell}>
                            <div className={styles.summaryIcon}>
                                <GroupIcon />
                            </div>
                            <div className={`uppercase ${styles.summaryLabel}`}>Players</div>
                            <div className={styles.summaryValue}>{playerCount}</div>
                        </div>
                        <div className={styles.summaryCell}>
                            <div className={styles.summaryIcon}>
                                <ScheduleIcon />
                            </div>
                            <div className={`uppercase ${styles.summaryLabel}`}>Duration</div>
                            <div className={styles.summaryValue}>{formatDurationShort(gameSettings.duration)}</div>
                        </div>
                    </Card>

                    <LeaderboardTable leaderboard={leaderboard} playerName={playerName} />
                </Stack>

                <Cluster justify="center">
                    <Button text="Back to Home" link="/" icon={<HomeIcon />} type="purple" />
                </Cluster>
            </Stack>
        </Page>
    );
};

export default GameEndPage;
