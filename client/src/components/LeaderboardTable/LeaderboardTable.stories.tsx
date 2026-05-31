import type { Meta, StoryObj } from '@storybook/react-vite';

import LeaderboardTable from './LeaderboardTable';

const meta = {
    title: 'Components/LeaderboardTable',
    component: LeaderboardTable,
    parameters: { layout: 'centered' },
    tags: ['autodocs'],
    decorators: [
        (Story) => (
            <div style={{ width: 560 }}>
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof LeaderboardTable>;

export default meta;
type Story = StoryObj<typeof meta>;

const FIVE_PLAYERS = [
    { playerName: 'Marie', score: 24 },
    { playerName: 'Alex', score: 21 },
    { playerName: 'You', score: 18 },
    { playerName: 'Chloé', score: 15 },
    { playerName: 'Jules', score: 9 },
];

const TWELVE_PLAYERS = [
    { playerName: 'Marie', score: 32 },
    { playerName: 'Alex', score: 28 },
    { playerName: 'Chloé', score: 25 },
    { playerName: 'Jules', score: 22 },
    { playerName: 'Léa', score: 19 },
    { playerName: 'You', score: 16 },
    { playerName: 'Antoine', score: 14 },
    { playerName: 'Sophie', score: 12 },
    { playerName: 'Pierre', score: 10 },
    { playerName: 'Manon', score: 7 },
    { playerName: 'Hugo', score: 4 },
    { playerName: 'Camille', score: 2 },
];

export const Default: Story = {
    args: {
        leaderboard: FIVE_PLAYERS,
        playerName: 'You',
    },
};

export const YouWon: Story = {
    args: {
        leaderboard: [
            { playerName: 'You', score: 30 },
            { playerName: 'Marie', score: 24 },
            { playerName: 'Alex', score: 21 },
            { playerName: 'Chloé', score: 15 },
            { playerName: 'Jules', score: 9 },
        ],
        playerName: 'You',
    },
};

export const NotInTopFive: Story = {
    args: {
        leaderboard: TWELVE_PLAYERS,
        playerName: 'You',
    },
    parameters: {
        docs: { description: { story: 'When the current player is past the cutoff, the "View Full Leaderboard" button appears. Click to expand and reveal the rest.' } },
    },
};

export const ManyPlayers: Story = {
    args: {
        leaderboard: TWELVE_PLAYERS,
        playerName: 'Marie',
        topN: 5,
    },
    parameters: {
        docs: { description: { story: 'Twelve players, default top-5 cutoff. Shows the expand button. Self-highlight isn\'t visible until expanded since "You" is past rank 5.' } },
    },
};

export const LongNames: Story = {
    args: {
        leaderboard: [
            { playerName: 'TheVeryLongUsernameOfAVerbatimPlayer', score: 42 },
            { playerName: 'AnotherExcessivelyLongName', score: 30 },
            { playerName: 'You', score: 25 },
            { playerName: 'MediumLengthName', score: 18 },
            { playerName: 'Bob', score: 10 },
        ],
        playerName: 'You',
    },
    parameters: {
        docs: { description: { story: 'Names that exceed the column width get ellipsized.' } },
    },
};

export const TwoPlayers: Story = {
    args: {
        leaderboard: [
            { playerName: 'You', score: 12 },
            { playerName: 'Marie', score: 8 },
        ],
        playerName: 'You',
    },
    parameters: {
        docs: { description: { story: 'Minimum two-player game. Only gold and silver ranks are visible.' } },
    },
};

export const TiedScores: Story = {
    args: {
        leaderboard: [
            { playerName: 'Marie', score: 20 },
            { playerName: 'Alex', score: 20 },
            { playerName: 'You', score: 20 },
            { playerName: 'Chloé', score: 12 },
            { playerName: 'Jules', score: 5 },
        ],
        playerName: 'You',
    },
    parameters: {
        docs: { description: { story: 'Multiple players with identical scores. Rank ordering is preserved from the input array — server\'s job to decide tie-breaks.' } },
    },
};
