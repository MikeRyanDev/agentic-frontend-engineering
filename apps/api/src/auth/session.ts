import cookiePlugin from "@fastify/cookie";
import sessionPlugin from "@fastify/session";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

import type { UserId } from "@afe/domain";

import type { ApiConfig } from "../config.js";
import { ApiError } from "../errors.js";

declare module "fastify" {
  interface Session {
    userId?: UserId;
  }
}

/** Registers cookie parsing and server-side browser session support. */
export async function registerSessionSupport(app: FastifyInstance, config: ApiConfig): Promise<void> {
  await app.register(cookiePlugin);
  await app.register(sessionPlugin, {
    secret: config.sessionSecret,
    cookieName: config.sessionCookieName,
    saveUninitialized: false,
    rolling: false,
    cookie: {
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      secure: config.sessionCookieSecure
    }
  });
}

/** Returns the authenticated user id stored in the current session, when present. */
export function getSessionUserId(request: FastifyRequest): UserId | undefined {
  const userId = request.session.get("userId");

  return typeof userId === "string" ? (userId as UserId) : undefined;
}

/** Returns the authenticated user id or raises a 401 API error. */
export function requireSessionUserId(request: FastifyRequest): UserId {
  const userId = getSessionUserId(request);

  if (userId === undefined) {
    throw new ApiError(401, "UNAUTHENTICATED", "Authentication is required.");
  }

  return userId;
}

/** Regenerates the browser session and stores the authenticated user id. */
export async function establishSession(request: FastifyRequest, userId: UserId): Promise<void> {
  await request.session.regenerate();
  request.session.set("userId", userId);
}

/** Destroys the browser session and expires its cookie on the response. */
export async function clearSession(request: FastifyRequest, reply: FastifyReply, config: ApiConfig): Promise<void> {
  await request.session.destroy();
  reply.clearCookie(config.sessionCookieName, { path: "/" });
}
