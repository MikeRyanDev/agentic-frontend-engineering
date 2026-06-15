import type {} from "@fastify/websocket";
import type { FastifyInstance, FastifyRequest } from "fastify";

import type { TodoListId } from "@afe/domain";

import { getSessionUserId } from "../auth/session.js";
import type { ApiConfig } from "../config.js";
import { isOriginAllowed } from "../security.js";
import type { InMemoryTodoRepository } from "../store.js";
import type { TodoEventHub } from "../todo-events.js";

interface RegisterTodoEventRoutesOptions {
  readonly app: FastifyInstance;
  readonly config: ApiConfig;
  readonly repository: InMemoryTodoRepository;
  readonly events: TodoEventHub;
}

interface ListEventParams {
  readonly listId: string;
}

/** Registers authenticated websocket streams for TODO-list and TODO-item events. */
export function registerTodoEventRoutes(options: RegisterTodoEventRoutesOptions): void {
  const { app, config, repository, events } = options;

  app.get(
    "/lists/events",
    { websocket: true },
    /** Streams all TODO events visible to the authenticated user. */
    (socket, request) => {
      if (!isOriginAllowed(config, request.headers.origin)) {
        closePolicyViolation(socket, "Origin is not allowed.");
        return;
      }

      const userId = getSessionUserId(request);

      if (userId === undefined) {
        closePolicyViolation(socket, "Authentication is required.");
        return;
      }

      sendJson(socket, {
        type: "todo-lists.snapshot",
        lists: repository.listListViewsForUser(userId)
      });

      const unsubscribe = events.subscribeToUser(userId, (event) => {
        sendJson(socket, event);
      });
      socket.on("close", unsubscribe);
    }
  );

  app.get(
    "/lists/:listId/events",
    { websocket: true },
    /** Streams TODO events for one list visible to the authenticated user. */
    (socket, request: FastifyRequest<{ Params: ListEventParams }>) => {
      if (!isOriginAllowed(config, request.headers.origin)) {
        closePolicyViolation(socket, "Origin is not allowed.");
        return;
      }

      const userId = getSessionUserId(request);

      if (userId === undefined) {
        closePolicyViolation(socket, "Authentication is required.");
        return;
      }

      const listId = request.params.listId as TodoListId;

      try {
        sendJson(socket, {
          type: "todo-list.snapshot",
          list: repository.getListViewForUser(listId, userId)
        });
      } catch {
        closePolicyViolation(socket, "List was not found.");
        return;
      }

      const unsubscribe = events.subscribeToList(userId, listId, (event) => {
        sendJson(socket, event);
      });
      socket.on("close", unsubscribe);
    }
  );
}

/** Sends one JSON-encoded websocket message. */
function sendJson(socket: { send: (data: string) => void }, payload: unknown): void {
  socket.send(JSON.stringify(payload));
}

/** Closes a websocket connection that is not authorized to receive a stream. */
function closePolicyViolation(socket: { close: (code: number, reason: string) => void }, reason: string): void {
  socket.close(1008, reason);
}
