/** Returns a random username: one of the given names followed by a number, e.g. "Kiwi417". */
export type GenerateUsername = () => string;

const createUsernameGenerator = (names: string[]): GenerateUsername => {
  return () => {
    const pick = (): string => names[Math.floor(Math.random() * names.length)];
    const randomInt = (): number => Math.floor(Math.random() * 1000);

    return pick() + randomInt();
  }
}

export default createUsernameGenerator;