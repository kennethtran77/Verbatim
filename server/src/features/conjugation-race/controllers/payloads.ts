import { RequestPayload } from "@verbatim/shared/events";

/** Runtime checks for Conjugation Race payloads; TypeScript types do not survive the network. */

export const isAnswerSubmission = (value: unknown): value is RequestPayload<'game:conjugationRace:submitAnswer'> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
  && Number.isInteger((value as Record<string, unknown>).verbNumber)
  && typeof (value as Record<string, unknown>).answer === 'string';
