import { Router as ExpressRouter } from "express";
import { RequestMethod, RouteHandler, Router } from "../../ports/router";
import { Logger } from "../../ports/logger";

/** Registers routes on an Express router; a reply is sent as JSON, with 400 for a failed one. */
export const createExpressRouter = (router: ExpressRouter, logger: Logger): Router => {
  const register = (method: RequestMethod) => <T>(path: string, handler: RouteHandler<T>) => {
    router[method](path, async (req, res) => {
      try {
        const response = await handler({
          pathParams: req.params,
          queryParams: req.query,
          body: req.body,
        });
        res.status(response.success ? 200 : 400).json(response);
      } catch (err) {
        // Express 4 does not handle rejected promises; an escaped rejection would crash the process.
        logger.error(`Error handling ${method.toUpperCase()} ${req.originalUrl}:`, err);
        res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
      }
    });
  };
  return {
    get: register('get'),
    post: register('post'),
    delete: register('delete'),
  };
};
