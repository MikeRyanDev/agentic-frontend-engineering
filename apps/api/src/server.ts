import fastify, { type FastifyInstance } from "fastify";
import websocketPlugin from "@fastify/websocket";

import type { ApiConfig } from "./config.js";
import { readApiConfig } from "./config.js";
import { registerAuthRoutes } from "./auth/routes.js";
import { registerSessionSupport } from "./auth/session.js";
import { toHttpError } from "./errors.js";
import { registerTodoEventRoutes } from "./routes/live.js";
import { assertMutatingRequestOrigin } from "./security.js";
import { registerRestRoutes } from "./routes/rest.js";
import { InMemoryTodoRepository } from "./store.js";
import { TodoEventHub } from "./todo-events.js";

export interface CreateApiServerOptions {
  readonly config?: ApiConfig;
  readonly repository?: InMemoryTodoRepository;
  readonly events?: TodoEventHub;
  readonly logger?: boolean;
}

/** Creates a configured Fastify API instance without starting a network listener. */
export async function createApiServer(options: CreateApiServerOptions = {}): Promise<FastifyInstance> {
  const config = options.config ?? readApiConfig();
  const repository = options.repository ?? new InMemoryTodoRepository();
  const events = options.events ?? new TodoEventHub();
  const app = fastify({
    logger: options.logger ?? false
  });

  app.setErrorHandler(
    /** Converts thrown domain, validation, and API errors into JSON responses. */
    (error, _request, reply) => {
      const httpError = toHttpError(error);
      return reply.code(httpError.statusCode).send(httpError.body);
    }
  );

  app.addHook(
    "onRequest",
    /** Rejects browser-originated mutating requests that are not explicitly allowed. */
    (request, _reply, done) => {
      assertMutatingRequestOrigin(config, request);
      done();
    }
  );

  await registerSessionSupport(app, config);
  await app.register(websocketPlugin);
  registerAuthRoutes({
    app,
    config,
    repository
  });
  registerTodoEventRoutes({
    app,
    config,
    events,
    repository
  });
  registerRestRoutes({
    events,
    app,
    repository
  });

  return app;
}
