import { GAME_CODE_LENGTH } from "@verbatim/shared/game";

export type GameCodeGenerator = (isCodeTaken: (code: string) => boolean) => GameCodeGeneratorService;

/** Generates a unique game code.
 * @returns a random game code
 */
export type GameCodeGeneratorService = () => string;

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

const createGameCodeGenerator: GameCodeGenerator = (isCodeTaken) => {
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
