import { GAME_CODE_LENGTH } from "@verbatim/shared/game";

/** Returns a random game code that no live game is using. */
export type GenerateGameCode = () => string;

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

const createGameCodeGenerator = (isCodeTaken: (code: string) => boolean): GenerateGameCode => {
  const generate = (): string => {
    let code = '';
    for (let i = 0; i < GAME_CODE_LENGTH; i++) {
      code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    }
    return code;
  };

  return () => {
    let code = generate();
    while (isCodeTaken(code)) {
      code = generate();
    }
    return code;
  };
};

export default createGameCodeGenerator;
