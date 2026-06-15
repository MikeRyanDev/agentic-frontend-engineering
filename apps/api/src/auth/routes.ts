import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";

import type { User } from "@afe/domain";

import type { ApiConfig } from "../config.js";
import { ApiError } from "../errors.js";
import { createUserId } from "../ids.js";
import type { InMemoryTodoRepository } from "../store.js";
import { hashPassword, verifyPassword } from "./passwords.js";
import { AuthRateLimiter } from "./rate-limit.js";
import { clearSession, establishSession, requireSessionUserId } from "./session.js";

const credentialsBodySchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(8)
});

export interface SafeUser {
  readonly id: User["id"];
  readonly username: string;
}

interface RegisterAuthRoutesOptions {
  readonly app: FastifyInstance;
  readonly config: ApiConfig;
  readonly repository: InMemoryTodoRepository;
}

/** Registers username/password auth endpoints backed by server-side sessions. */
export function registerAuthRoutes(options: RegisterAuthRoutesOptions): void {
  const { app, config, repository } = options;
  const rateLimiter = new AuthRateLimiter(config.authRateLimitMax, config.authRateLimitWindowMs);

  app.post(
    "/auth/register",
    /** Creates a password-authenticated user and establishes a browser session. */
    async (request, reply) => {
      const body = credentialsBodySchema.parse(request.body);
      enforceAuthRateLimit(rateLimiter, request, "register");

      if (repository.findUserByUsername(body.username) !== undefined) {
        throw new ApiError(409, "USERNAME_EXISTS", "Username is already registered.");
      }

      const user = repository.createUser({
        id: createUserId(),
        username: body.username,
        passwordHash: await hashPassword(body.password),
        now: new Date().toISOString()
      });
      await establishSession(request, user.id);

      return reply.code(201).send({ user: toSafeUser(user) });
    }
  );

  app.post(
    "/auth/login",
    /** Authenticates credentials generically and establishes a fresh browser session. */
    async (request) => {
      const body = credentialsBodySchema.parse(request.body);
      enforceAuthRateLimit(rateLimiter, request, "login");
      const user = repository.findUserByUsername(body.username);

      if (user === undefined || !(await verifyPassword(user.passwordHash, body.password))) {
        throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid username or password.");
      }

      await establishSession(request, user.id);

      return { user: toSafeUser(user) };
    }
  );

  app.post(
    "/auth/logout",
    /** Destroys the current browser session and clears the session cookie. */
    async (request, reply) => {
      await clearSession(request, reply, config);
      return reply.code(204).send();
    }
  );

  app.get(
    "/auth/session",
    /** Returns the current safe user when a browser session is authenticated. */
    (request) => {
      const userId = requireSessionUserId(request);
      return { user: toSafeUser(repository.getUser(userId)) };
    }
  );
}

/** Removes password material from a user before sending it over HTTP. */
function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    username: user.username
  };
}

/** Enforces the in-memory auth rate limit for one request action. */
function enforceAuthRateLimit(rateLimiter: AuthRateLimiter, request: FastifyRequest, action: string): void {
  const result = rateLimiter.consume(`${request.ip}:${action}`);

  if (result.allowed) {
    return;
  }

  throw new ApiError(429, "RATE_LIMITED", "Too many authentication attempts. Try again later.");
}
