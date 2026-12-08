/** A reply to a request: whether it worked, a message a player can read, and any data it returns. */
export default interface Response<T = void> {
  success: boolean;
  message: string;
  data?: T;
}
