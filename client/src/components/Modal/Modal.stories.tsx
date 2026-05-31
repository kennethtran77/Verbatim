import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import Modal from './Modal';
import Button from '../Button/Button';
import Stack from '../Stack/Stack';

const meta = {
    title: 'Components/Modal',
    component: Modal,
    parameters: { layout: 'fullscreen' },
    tags: ['autodocs'],
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

type DemoProps = Omit<React.ComponentProps<typeof Modal>, 'active' | 'onClose'> & {
    triggerLabel?: string;
};

const ModalDemo = ({ triggerLabel = 'Open Modal', title, children, ...rest }: DemoProps) => {
    const [active, setActive] = useState(false);
    return (
        <div style={{ padding: 40 }}>
            <Button text={triggerLabel} type="yellow" onClick={() => setActive(true)} />
            <Modal {...rest} active={active} onClose={() => setActive(false)} title={title}>
                {children}
            </Modal>
        </div>
    );
};

export const Default: Story = {
    args: { active: false, onClose: () => {} },
    render: () => (
        <ModalDemo>
            Game code is invalid. Check the code and try again.
        </ModalDemo>
    ),
};

export const WithTitle: Story = {
    args: { active: false, onClose: () => {} },
    render: () => (
        <ModalDemo title="Couldn't join game">
            Game code is invalid. Check the code and try again.
        </ModalDemo>
    ),
};

export const Validation: Story = {
    args: { active: false, onClose: () => {} },
    render: () => (
        <ModalDemo triggerLabel="Show validation error" title="Heads up">
            You must have at least one tense selected.
        </ModalDemo>
    ),
};

export const LongBody: Story = {
    args: { active: false, onClose: () => {} },
    render: () => (
        <ModalDemo triggerLabel="Open scrollable modal" title="Game details">
            <Stack gap={12}>
                <p style={{ margin: 0 }}>
                    Conjugation Race is a real-time multiplayer game where you compete to conjugate French verbs faster than your opponents.
                </p>
                <p style={{ margin: 0 }}>
                    Each round presents a verb with a subject and a tense. Type the correct conjugation and press Enter (or hit Submit) to score a point. Skip if you're stuck — but you don't get points for skipped verbs.
                </p>
                <p style={{ margin: 0 }}>
                    The game ends when the timer runs out. Highest score wins.
                </p>
                <p style={{ margin: 0 }}>
                    Accents matter: 'a' is not the same as 'à'. Reflexive verbs are marked with a loop icon — remember to include the reflexive pronoun.
                </p>
                <p style={{ margin: 0 }}>
                    Practice tense by tense in the Create Game screen — you control which tenses appear in the round.
                </p>
            </Stack>
        </ModalDemo>
    ),
};

export const AlwaysOpen: Story = {
    args: { active: false, onClose: () => {} },
    parameters: {
        docs: { description: { story: 'Statically rendered open state — useful for visual review without clicking through.' } },
    },
    render: () => (
        <div style={{ padding: 40, minHeight: 400 }}>
            <Modal active onClose={() => {}} title="Heads up">
                You must have at least one tense selected.
            </Modal>
        </div>
    ),
};
