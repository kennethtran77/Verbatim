import { Logger } from "../../ports/logger";

/** Logs to the console; in production only errors are written. */
export const createConsoleLogger = (env: 'dev' | 'prod'): Logger => ({
  info: (...args) => { if (env === 'dev') console.info(...args); },
  warn: (...args) => { if (env === 'dev') console.warn(...args); },
  error: (...args) => { console.error(...args); },
});
