import { GAME_CODE_LENGTH } from "@verbatim/shared/game";

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/** A random game code, such as "K7Q2ZD". It may already be in use; the caller checks. */
export const randomGameCode = (): string => {
  let code = '';
  for (let i = 0; i < GAME_CODE_LENGTH; i++) {
    code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return code;
};
