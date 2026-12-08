# Verb data

`common_verbs.json` lists the 1,000 most frequent French verbs that the conjugation data
(`french-verbs-lefff`) covers, each with its frequency in occurrences per million words.
Conjugation Race picks verbs from this list, more often the more frequent a verb is.

Regenerate it with [`scripts/build_verb_list.mjs`](../../../../scripts/build_verb_list.mjs),
which also holds the verbs asked reflexively (`se souvenir`) and the verbs left out.

## Source and licence

The frequencies are derived from **Lexique 3.83** by Boris New and Christophe Pallier
(<http://www.lexique.org>): the mean of each verb's lemma frequency in film subtitles
(`freqlemfilms2`) and in books (`freqlemlivres`).

New, B., Pallier, C., Brysbaert, M., & Ferrand, L. (2004). Lexique 2: A new French lexical
database. *Behavior Research Methods, Instruments, & Computers*, 36(3), 516–524.

Lexique is published under the Creative Commons Attribution-ShareAlike 4.0 International
licence ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)), and so is
`common_verbs.json`. The rest of this repository keeps its own licence.
