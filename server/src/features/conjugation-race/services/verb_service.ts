import { Subject, Verb } from "../models/conjugation_race";
import { Tense, TenseValue } from "../../game/models/tenses";
import commonVerbs from "../data/common_verbs.json";

export interface VerbService {
  /** Picks distinct verbs, the more frequent in everyday French the more likely, each with a tense and subject it has a form for. */
  generateUniqueVerbs: (amount: number, tenses: Tense[]) => Verb[];
  /** The answer shown as the correction. */
  conjugateVerb: (verb: Verb) => string;
  /** Every answer accepted as correct, starting with `conjugateVerb`'s. */
  acceptedAnswers: (verb: Verb) => string[];
}

/** A verb the game can ask, with its frequency in occurrences per million words. */
export interface WeightedVerb {
  /** Reflexive verbs carry their pronoun: "se souvenir", "s'asseoir". */
  infinitive: string;
  frequency: number;
}

type Gender = 'M' | 'F';
type GrammaticalNumber = 'S' | 'P';
type Agreement = [Gender, GrammaticalNumber];

/** Each subject's person index in the conjugation tables, and the participle agreements it allows with être, the first one shown. */
const SUBJECTS: Record<Subject, { index: number; agreements: Agreement[] }> = {
  je: { index: 0, agreements: [['M', 'S'], ['F', 'S']] },
  tu: { index: 1, agreements: [['M', 'S'], ['F', 'S']] },
  il: { index: 2, agreements: [['M', 'S']] },
  elle: { index: 2, agreements: [['F', 'S']] },
  on: { index: 2, agreements: [['M', 'P'], ['M', 'S'], ['F', 'P'], ['F', 'S']] },
  nous: { index: 3, agreements: [['M', 'P'], ['F', 'P']] },
  vous: { index: 4, agreements: [['M', 'P'], ['F', 'P'], ['M', 'S'], ['F', 'S']] },
  ils: { index: 5, agreements: [['M', 'P']] },
  elles: { index: 5, agreements: [['F', 'P']] },
};

const ALL_SUBJECTS = Object.keys(SUBJECTS) as Subject[];
const IMPERATIVE_SUBJECTS: Subject[] = ['tu', 'vous'];

/** Where each tense's forms live in the Lefff tables. Compound tenses are built from the auxiliary and the participle. */
const LEFFF_TENSE: Record<TenseValue, string> = {
  PRESENT: 'P',
  PASSE_COMPOSE: 'P',
  IMPARFAIT: 'I',
  PASSE_SIMPLE: 'J',
  PLUS_QUE_PARFAIT: 'I',
  CONDITIONNEL_PRESENT: 'C',
  SUBJONCTIF_PRESENT: 'S',
  SUBJONCTIF_IMPARFAIT: 'T',
  IMPERATIF_PRESENT: 'Y',
};

const isCompound = (tense: TenseValue) => tense === 'PASSE_COMPOSE' || tense === 'PLUS_QUE_PARFAIT';

/**
 * Verbs of movement that take être without an object ("je suis sorti") and avoir with one
 * ("j'ai sorti le chien"). The game gives no object, so both are right; être is shown.
 */
const EITHER_AUXILIARY = new Set([
  'accourir', 'demeurer', 'descendre', 'monter', 'passer', 'redescendre', 'remonter',
  'rentrer', 'repasser', 'ressortir', 'ressusciter', 'retourner', 'sortir',
]);

/**
 * How strongly frequency drives the draw: 1 follows real usage, 0 ignores it. At 0.75 a round
 * of 25 verbs has about 12 from the 100 most common and 4 from below the 500th, so it stays
 * familiar with some stretch. Raw frequency (1) would ask être and avoir nearly every round.
 */
const WEIGHT_EXPONENT = 0.75;

const REFLEXIVE_PREFIX = /^(se\s+|s')/;

/** Splits "se souvenir" into the verb the tables know and whether it is reflexive. */
const parseInfinitive = (infinitive: string) => ({
  base: infinitive.replace(REFLEXIVE_PREFIX, ''),
  reflexive: REFLEXIVE_PREFIX.test(infinitive),
});

const createVerbService = (
  pool: WeightedVerb[] = commonVerbs,
  random: () => number = Math.random,
): VerbService => {
  const Lefff = require('french-verbs-lefff/dist/conjugations.json');
  const FrenchVerbs = require('french-verbs');

  const verbs = pool.filter(verb => Lefff[parseInfinitive(verb.infinitive).base]);

  /** Whether the tables have this verb's form for a person in a tense; some verbs lack a tense or a person (falloir has only "il"). */
  const hasForm = (base: string, tense: TenseValue, index: number) => {
    const forms = Lefff[base][LEFFF_TENSE[tense]];
    if (!forms) return false;
    if (isCompound(tense) && !Lefff[base].K) return false;
    const form = forms[index];
    return form != null && form !== 'NA';
  };

  /** The subjects a verb can be asked with in a tense; empty when it has no form there. */
  const subjectsFor = (infinitive: string, tense: TenseValue): Subject[] => {
    const { base, reflexive } = parseInfinitive(infinitive);
    // The tables give "te souviens" for the imperative, not "souviens-toi".
    if (tense === 'IMPERATIF_PRESENT' && reflexive) return [];
    // Impersonal verbs (falloir, pleuvoir) have no "je": ask them with "il" only, never "elle" or "on".
    const impersonal = !hasForm(base, 'PRESENT', SUBJECTS.je.index);
    const candidates = impersonal ? ['il' as Subject] : tense === 'IMPERATIF_PRESENT' ? IMPERATIVE_SUBJECTS : ALL_SUBJECTS;
    return candidates.filter(subject => hasForm(base, tense, SUBJECTS[subject].index));
  };

  const pick = <T>(items: T[]): T => items[Math.floor(random() * items.length)];

  /**
   * Orders verbs at random, each weighted by its frequency to the power WEIGHT_EXPONENT
   * (Efraimidis–Spirakis sampling without replacement).
   */
  const weightedOrder = () => verbs
    .map(verb => ({ verb, key: Math.log(1 - random()) / verb.frequency ** WEIGHT_EXPONENT }))
    .sort((a, b) => b.key - a.key)
    .map(({ verb }) => verb);

  const acceptedAnswers = (verb: Verb): string[] => {
    const { base, reflexive } = parseInfinitive(verb.infinitive);
    const pronominal = reflexive || verb.pronominal;
    const subject = SUBJECTS[verb.subject];

    const conjugate = (aux: 'ETRE' | 'AVOIR', [gender, number]: Agreement): string => FrenchVerbs.getConjugation(
      Lefff,
      base,
      verb.tense.value,
      subject.index,
      { agreeGender: gender, agreeNumber: number, aux },
      pronominal,
    );

    if (!isCompound(verb.tense.value)) return [conjugate('AVOIR', ['M', 'S'])];

    const auxiliaries: ('ETRE' | 'AVOIR')[] =
      pronominal || FrenchVerbs.alwaysAuxEtre(base) ? ['ETRE']
      : EITHER_AUXILIARY.has(base) ? ['ETRE', 'AVOIR']
      : ['AVOIR'];

    // With être the participle agrees with the subject; with avoir it does not.
    const answers = auxiliaries.flatMap(aux => aux === 'ETRE'
      ? subject.agreements.map(agreement => conjugate(aux, agreement))
      : [conjugate(aux, ['M', 'S'])]);
    return [...new Set(answers)];
  };

  return {
    generateUniqueVerbs(amount, tenses) {
      const generated: Verb[] = [];

      for (const { infinitive } of weightedOrder()) {
        if (generated.length >= amount) break;

        const options = tenses
          .map(tense => ({ tense, subjects: subjectsFor(infinitive, tense.value) }))
          .filter(option => option.subjects.length > 0);
        if (options.length === 0) continue;

        const { tense, subjects } = pick(options);
        generated.push({
          infinitive,
          tense,
          subject: pick(subjects),
          pronominal: parseInfinitive(infinitive).reflexive,
        });
      }

      return generated;
    },
    conjugateVerb: verb => acceptedAnswers(verb)[0],
    acceptedAnswers,
  };
};

export default createVerbService;
