import { ClientPayload, ClientToServerEvents } from "@verbatim/shared/events";

/** Runtime checks for client payloads; TypeScript types do not survive the network. */

type Payload<K extends keyof ClientToServerEvents> = ClientPayload<ClientToServerEvents[K]>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const isNonNegativeInteger = (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= 0;

export const INVALID_REQUEST = { success: false, message: 'Invalid request.' } as const;

export const isGameCodePayload = (value: unknown): value is Payload<'game:joinGame'> =>
    isRecord(value) && typeof value.gameCode === 'string';

export const isCreateGamePayload = (value: unknown): value is Payload<'game:createGame'> =>
    isRecord(value)
    && typeof value.mode === 'string'
    && isRecord(value.duration)
    && isNonNegativeInteger(value.duration.minutes)
    && isNonNegativeInteger(value.duration.seconds)
    && Array.isArray(value.tenses)
    && value.tenses.every(tense => typeof tense === 'string')
    && isNonNegativeInteger(value.maxPlayers);
