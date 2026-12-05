export interface Tense {
  display: string;
  value: TenseValue;
}

export const tenseNames = [
  'PRESENT',
  'PASSE_COMPOSE',
  'IMPARFAIT',
  'PASSE_SIMPLE',
  'PLUS_QUE_PARFAIT',
  'CONDITIONNEL_PRESENT',
  'SUBJONCTIF_PRESENT',
  'SUBJONCTIF_IMPARFAIT',
  'IMPERATIF_PRESENT'
] as const;

/** Display names are "Mood tense", in French sentence case, so every tense reads the same way. */
export const tenses: Tense[] = [
  { display: 'Indicatif présent', value: 'PRESENT' },
  { display: 'Indicatif passé composé', value: 'PASSE_COMPOSE' },
  { display: 'Indicatif imparfait', value: 'IMPARFAIT' },
  { display: 'Indicatif passé simple', value: 'PASSE_SIMPLE' },
  { display: 'Indicatif plus-que-parfait', value: 'PLUS_QUE_PARFAIT' },
  { display: 'Conditionnel présent', value: 'CONDITIONNEL_PRESENT' },
  { display: 'Subjonctif présent', value: 'SUBJONCTIF_PRESENT' },
  { display: 'Subjonctif imparfait', value: 'SUBJONCTIF_IMPARFAIT' },
  { display: 'Impératif présent', value: 'IMPERATIF_PRESENT' },
];

export type TenseValue = typeof tenseNames[number];
