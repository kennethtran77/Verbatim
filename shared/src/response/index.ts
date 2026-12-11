/** A reply to a request: whether it worked, a message a player can read, and any data it returns. */
export default interface Response<T = void> {
  success: boolean;
  message: string;
  data?: T;
}

/** A successful reply, with optional data. */
export const ok = <T>(message: string, data?: T): Response<T> => ({ success: true, message, data });

/** A failed reply; the message says why, in words a player can read. */
export const fail = (message: string): Response<never> => ({ success: false, message });
