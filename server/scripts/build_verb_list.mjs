// Builds src/features/conjugation-race/data/common_verbs.json: the verbs Conjugation Race
// asks about, with how often each is used.
//
// Frequencies come from Lexique 3.83 (http://www.lexique.org, CC BY-SA 4.0): the mean of a
// verb's lemma frequency in film subtitles and in books, in occurrences per million words.
// Download Lexique383.zip from the site, unzip it, then from server/:
//
//   node scripts/build_verb_list.mjs path/to/Lexique383.tsv
//
// Only verbs the conjugation data (french-verbs-lefff) knows are kept.

import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const POOL_SIZE = 1000;
const OUTPUT = fileURLToPath(new URL('../src/features/conjugation-race/data/common_verbs.json', import.meta.url));

/** Verbs used almost only reflexively: asked as "se souvenir", never as "souvenir". */
const REFLEXIVE = new Set([
  'acharner', 'accroupir', 'agenouiller', 'apprêter', 'asseoir', 'attarder', 'balader',
  'débrouiller', 'dépêcher', 'écrier', 'écrouler', 'effondrer', 'efforcer', 'emparer',
  'enfuir', 'envoler', 'évader', 'évanouir', 'habituer', 'marrer', 'méfier', 'moquer',
  'réfugier', 'résigner', 'soucier', 'souvenir', 'taire',
]);

/**
 * Left out: crude or upsetting verbs a film-subtitle corpus ranks highly, and lemmas whose
 * frequency comes from an adjective (désolé, doué, parfait) rather than the verb.
 */
const EXCLUDED = new Set([
  'baiser', 'bander', 'chier', 'déconner', 'emmerder', 'ficher', 'foutre', 'pisser', 'péter',
  'sucer', 'suicider', 'violer',
  'désoler', 'douer', 'parfaire', 'sacrer', 'saurer',
]);

const reflexive = (verb) => (/^[aeiouhéèêâîôû]/.test(verb) ? `s'${verb}` : `se ${verb}`);

const [lexiquePath] = process.argv.slice(2);
if (!lexiquePath) {
  console.error('Usage: node scripts/build_verb_list.mjs path/to/Lexique383.tsv');
  process.exit(1);
}

const require = createRequire(import.meta.url);
const conjugations = require('french-verbs-lefff/dist/conjugations.json');

const [header, ...rows] = readFileSync(lexiquePath, 'utf8').split('\n');
const column = (name) => header.split('\t').indexOf(name);
const LEMMA = column('lemme'), CATEGORY = column('cgram');
const FILMS = column('freqlemfilms2'), BOOKS = column('freqlemlivres');

// Each row is one word form and repeats its lemma's frequency, so keep one value per lemma
// and category. être and avoir are counted both as verbs (VER) and as auxiliaries (AUX).
const frequencies = new Map();
for (const row of rows) {
  const cells = row.split('\t');
  const category = cells[CATEGORY];
  if (category !== 'VER' && category !== 'AUX') continue;
  const lemma = cells[LEMMA];
  const byCategory = frequencies.get(lemma) ?? {};
  byCategory[category] ??= (Number(cells[FILMS]) + Number(cells[BOOKS])) / 2;
  frequencies.set(lemma, byCategory);
}

const verbs = [...frequencies]
  .filter(([lemma]) => conjugations[lemma] && !EXCLUDED.has(lemma))
  .map(([lemma, byCategory]) => ({
    infinitive: REFLEXIVE.has(lemma) ? reflexive(lemma) : lemma,
    frequency: Math.round(((byCategory.VER ?? 0) + (byCategory.AUX ?? 0)) * 100) / 100,
  }))
  .sort((a, b) => b.frequency - a.frequency)
  .slice(0, POOL_SIZE);

writeFileSync(OUTPUT, JSON.stringify(verbs, null, 0).replace(/},{/g, '},\n{') + '\n');
console.log(`Wrote ${verbs.length} verbs to ${OUTPUT}`);
