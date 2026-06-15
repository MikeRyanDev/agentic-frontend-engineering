import type { FastifyRequest } from "fastify";

import type { ApiConfig } from "./config.js";
import { ApiError } from "./errors.js";

const mutatingMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** Returns whether a browser Origin header is allowed by the API config. */
export function isOriginAllowed(config: ApiConfig, origin: string | undefined): boolean {
  if (origin === undefined) {
    return true;
  }

  if (config.allowedOrigins.length === 0) {
    return true;
  }

  return config.allowedOrigins.includes(origin);
}

/** Raises a 403 when a mutating REST request has a disallowed Origin header. */
export function assertMutatingRequestOrigin(config: ApiConfig, request: FastifyRequest): void {
  if (!mutatingMethods.has(request.method)) {
    return;
  }

  if (isOriginAllowed(config, request.headers.origin)) {
    return;
  }

  throw new ApiError(403, "DISALLOWED_ORIGIN", "Request origin is not allowed.");
}
