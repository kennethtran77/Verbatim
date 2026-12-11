import Response from "@verbatim/shared/response";

/** An HTTP request, as a route sees it. */
export interface Request {
  /** Named parts of the path, such as `code` in `/:code`. */
  pathParams: Record<string, string>;
  queryParams: Record<string, unknown>;
  /** Untrusted: check it before use. */
  body: unknown;
}

/** Answers one route's requests. */
export type RouteHandler<T> = (request: Request) => Response<T> | Promise<Response<T>>;

export type RequestMethod = 'get' | 'post' | 'delete';

/** Registers route handlers by method and path. */
export interface Router {
  get: <T>(path: string, handler: RouteHandler<T>) => void;
  post: <T>(path: string, handler: RouteHandler<T>) => void;
  delete: <T>(path: string, handler: RouteHandler<T>) => void;
}

/** A feature's routes: registers them on the router it is given. */
export type RouteBinder = (router: Router) => void;
