import { describe, it, expect } from 'vitest';
import createVerbService from '../../../src/features/conjugation-race/services/verb_service';
import { Tense, tenses } from '../../../src/features/game/models/tenses';
import { Verb } from '../../../src/features/conjugation-race/models/conjugation_race';

const PRESENT: Tense = { display: 'Indicatif Présent', value: 'PRESENT' };
const PASSE_COMPOSE: Tense = { display: 'Indicatif passé composé', value: 'PASSE_COMPOSE' };
const IMPERATIF: Tense = { display: 'Impératif Présent', value: 'IMPERATIF_PRESENT' };

describe('VerbService', () => {
  describe('generateUniqueVerbs', () => {
    it('returns an empty array when amount < 1', () => {
      const service = createVerbService();
      expect(service.generateUniqueVerbs(0, [PRESENT])).toEqual([]);
      expect(service.generateUniqueVerbs(-5, [PRESENT])).toEqual([]);
    });

    it('returns the requested number of verbs', () => {
      const service = createVerbService();
      const verbs = service.generateUniqueVerbs(10, [PRESENT]);
      expect(verbs).toHaveLength(10);
    });

    it('only generates verbs in the requested tenses', () => {
      const service = createVerbService();
      const verbs = service.generateUniqueVerbs(20, [PRESENT]);
      verbs.forEach(verb => {
        expect(verb.tense.value).toBe('PRESENT');
      });
    });

    it('restricts subjects to "tu" and "vous" for IMPERATIF_PRESENT', () => {
      const service = createVerbService();
      const verbs = service.generateUniqueVerbs(30, [IMPERATIF]);
      verbs.forEach(verb => {
        expect(['tu', 'vous']).toContain(verb.subject);
      });
    });

    it('produces verbs with all required fields', () => {
      const service = createVerbService();
      const [verb] = service.generateUniqueVerbs(1, [PRESENT]);
      expect(verb).toMatchObject({
        infinitive: expect.any(String),
        tense: expect.objectContaining({ value: expect.any(String) }),
        subject: expect.any(String),
        pronominal: expect.any(Boolean),
      });
    });

    it('returns verbs with unique infinitives within a single call', () => {
      const service = createVerbService();
      const verbs = service.generateUniqueVerbs(50, [PRESENT]);
      const infinitives = verbs.map(v => v.infinitive);
      expect(new Set(infinitives).size).toBe(infinitives.length);
    });

    it('favours common verbs over rare ones', () => {
      const pool = [
        { infinitive: 'parler', frequency: 10000 },
        { infinitive: 'cuveler', frequency: 1 },
      ];
      let firstIsCommon = 0;
      for (let i = 0; i < 200; i++) {
        const [first] = createVerbService(pool).generateUniqueVerbs(1, [PRESENT]);
        if (first.infinitive === 'parler') firstIsCommon++;
      }
      // With frequency weighting, parler leads over 99% of the time.
      expect(firstIsCommon).toBeGreaterThan(180);
    });

    it('asks mostly everyday verbs', () => {
      const everyday = new Set(['être', 'avoir', 'faire', 'aller', 'dire', 'pouvoir', 'vouloir', 'voir', 'savoir', 'devoir', 'venir', 'prendre']);
      let seen = 0;
      for (let i = 0; i < 20; i++) {
        seen += createVerbService().generateUniqueVerbs(30, [PRESENT]).filter(v => everyday.has(v.infinitive)).length;
      }
      // Under the old uniform draw over ~7,800 verbs this averaged under 0.05 per round.
      expect(seen / 20).toBeGreaterThan(1);
    });

    it('asks pouvoir in tenses it has, though it has no imperative', () => {
      const service = createVerbService([{ infinitive: 'pouvoir', frequency: 1 }]);
      expect(service.generateUniqueVerbs(1, [PRESENT])).toHaveLength(1);
      expect(service.generateUniqueVerbs(1, [IMPERATIF])).toHaveLength(0);
    });

    it('asks impersonal verbs with "il" only', () => {
      const service = createVerbService([{ infinitive: 'falloir', frequency: 1 }]);
      for (let i = 0; i < 20; i++) {
        const [verb] = service.generateUniqueVerbs(1, [PRESENT]);
        expect(verb.subject).toBe('il');
        expect(service.conjugateVerb(verb)).toBe('faut');
      }
    });

    it('marks reflexive verbs as pronominal and never asks their imperative', () => {
      const service = createVerbService([{ infinitive: 'se souvenir', frequency: 1 }]);
      expect(service.generateUniqueVerbs(1, [PRESENT])[0].pronominal).toBe(true);
      expect(service.generateUniqueVerbs(1, [IMPERATIF])).toHaveLength(0);
    });

    it('can conjugate every verb it asks, in every tense', () => {
      const service = createVerbService();
      for (const tense of tenses) {
        const verbs = service.generateUniqueVerbs(1000, [tense]);
        expect(verbs.length).toBeGreaterThan(900);
        for (const verb of verbs) {
          expect(() => service.acceptedAnswers(verb), `${verb.subject} ${verb.infinitive} ${tense.value}`).not.toThrow();
          expect(service.conjugateVerb(verb).length).toBeGreaterThan(0);
        }
      }
    });
  });

  describe('acceptedAnswers', () => {
    const verb = (infinitive: string, subject: Verb['subject'], tense = PASSE_COMPOSE, pronominal = false): Verb =>
      ({ infinitive, subject, tense, pronominal });

    it('accepts both auxiliaries for verbs of movement, showing être', () => {
      const service = createVerbService();
      expect(service.acceptedAnswers(verb('sortir', 'je'))).toEqual(['suis sorti', 'suis sortie', 'ai sorti']);
    });

    it('uses être and agreement for reflexive verbs', () => {
      const service = createVerbService();
      expect(service.acceptedAnswers(verb('se souvenir', 'elle', PASSE_COMPOSE, true))).toEqual(['s\'est souvenue']);
      expect(service.conjugateVerb(verb('s\'asseoir', 'je', PRESENT, true))).toBe('m\'assois');
    });

    it('accepts any agreement "vous" can take, showing the plural', () => {
      const service = createVerbService();
      expect(service.acceptedAnswers(verb('aller', 'vous'))).toEqual(['êtes allés', 'êtes allées', 'êtes allé', 'êtes allée']);
    });

    it('accepts one answer for avoir verbs', () => {
      const service = createVerbService();
      expect(service.acceptedAnswers(verb('manger', 'elles'))).toEqual(['ont mangé']);
    });
  });

  describe('conjugateVerb', () => {
    it('conjugates "parler" in présent for "je" as "parle"', () => {
      const service = createVerbService();
      const result = service.conjugateVerb({
        infinitive: 'parler',
        tense: PRESENT,
        subject: 'je',
        pronominal: false,
      });
      expect(result).toBe('parle');
    });

    it('conjugates "être" in présent for "je" as "suis"', () => {
      const service = createVerbService();
      const result = service.conjugateVerb({
        infinitive: 'être',
        tense: PRESENT,
        subject: 'je',
        pronominal: false,
      });
      expect(result).toBe('suis');
    });

    it('conjugates "avoir" in présent for "nous" as "avons"', () => {
      const service = createVerbService();
      const result = service.conjugateVerb({
        infinitive: 'avoir',
        tense: PRESENT,
        subject: 'nous',
        pronominal: false,
      });
      expect(result).toBe('avons');
    });

    it('returns a non-empty string for any generated verb', () => {
      const service = createVerbService();
      const [verb] = service.generateUniqueVerbs(1, [PRESENT]);
      const result = service.conjugateVerb(verb);
      expect(result).toBeTypeOf('string');
      expect(result.length).toBeGreaterThan(0);
    });
  });
});
