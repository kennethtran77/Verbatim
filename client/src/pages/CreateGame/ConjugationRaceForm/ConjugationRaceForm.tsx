import MenuBookIcon from '@mui/icons-material/MenuBook';

import ChipToggle from "../../../components/ChipToggle/ChipToggle";
import MoodBadge, { MoodVariant } from "../../../components/MoodBadge/MoodBadge";
import SectionHeader from "../../../components/SectionHeader/SectionHeader";
import { TenseValue } from "../../../models/tenses";

import styles from './ConjugationRaceForm.module.css';

export type Tenses = {
    [key in TenseValue]: boolean;
};

export interface ConjugationRaceFormProps {
    tenses: Tenses;
    handleToggleTense: (tense: TenseValue) => void;
}

type MoodConfig = {
    variant: MoodVariant;
    name: string;
    tenses: { value: TenseValue; display: string }[];
};

const MOODS: MoodConfig[] = [
    {
        variant: 'indicatif',
        name: 'Indicatif',
        tenses: [
            { value: 'PRESENT', display: 'Présent' },
            { value: 'PASSE_COMPOSE', display: 'Passé composé' },
            { value: 'IMPARFAIT', display: 'Imparfait' },
            { value: 'PASSE_SIMPLE', display: 'Passé simple' },
            { value: 'PLUS_QUE_PARFAIT', display: 'Plus-que-parfait' },
        ],
    },
    {
        variant: 'conditionnel',
        name: 'Conditionnel',
        tenses: [
            { value: 'CONDITIONNEL_PRESENT', display: 'Présent' },
        ],
    },
    {
        variant: 'subjonctif',
        name: 'Subjonctif',
        tenses: [
            { value: 'SUBJONCTIF_PRESENT', display: 'Présent' },
            { value: 'SUBJONCTIF_IMPARFAIT', display: 'Imparfait' },
        ],
    },
    {
        variant: 'imperatif',
        name: 'Impératif',
        tenses: [
            { value: 'IMPERATIF_PRESENT', display: 'Présent' },
        ],
    },
];

const ConjugationRaceForm = ({ tenses, handleToggleTense }: ConjugationRaceFormProps) => {
    return (
        <section>
            <SectionHeader icon={<MenuBookIcon />} title="Tenses" />
            <div className={styles.moods}>
                {MOODS.map((mood) => (
                    <div key={mood.variant} className={styles.moodRow}>
                        <MoodBadge variant={mood.variant} />
                        <span className={styles.moodName}>{mood.name}</span>
                        <div className={styles.chips}>
                            {mood.tenses.map((t) => (
                                <ChipToggle
                                    key={t.value}
                                    label={t.display}
                                    checked={tenses[t.value]}
                                    onChange={() => handleToggleTense(t.value)}
                                />
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
};

export default ConjugationRaceForm;
