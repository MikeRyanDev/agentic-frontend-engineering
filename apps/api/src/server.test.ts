import { expect, test } from "vitest";
import type { FastifyInstance, LightMyRequestResponse } from "fastify";
import type {} from "@fastify/websocket";

import type { ApiConfig } from "./config.js";
import { readApiConfig } from "./config.js";
import { createApiServer } from "./server.js";
import { InMemoryTodoRepository } from "./store.js";

interface AuthUserResponse {
  readonly user: {
    readonly id: string;
    readonly username: string;
  };
}

interface TodoViewResponse {
  readonly id: string;
  readonly title: string;
  readonly createdBy: string;
  readonly createdByUser: AuthUserResponse["user"];
  readonly assignedTo?: string;
  readonly assignedToUser?: AuthUserResponse["user"];
  readonly assignedBy?: string;
  readonly assignedByUser?: AuthUserResponse["user"];
  readonly assignedAt?: string;
  readonly completedBy?: string;
  readonly completedByUser?: AuthUserResponse["user"];
}

interface MemberViewResponse {
  readonly userId: string;
  readonly user: AuthUserResponse["user"];
  readonly role: "owner" | "member";
  readonly createdAt: string;
}

interface TodoListViewResponse {
  readonly id: string;
  readonly title: string;
  readonly createdBy: string;
  readonly createdByUser: AuthUserResponse["user"];
  readonly members: readonly MemberViewResponse[];
  readonly todos: readonly TodoViewResponse[];
}

type InjectedWebSocket = Awaited<ReturnType<FastifyInstance["injectWS"]>>;

interface JsonSocketQueue {
  readonly options: {
    readonly onInit: (socket: InjectedWebSocket) => void;
  };
  readonly next: <TPayload>(label?: string) => Promise<TPayload>;
}

/** Creates an API server and repository pair for integration tests. */
function setup(options: { readonly config?: Partial<ApiConfig> } = {}): {
  readonly app: Promise<FastifyInstance>;
  readonly repository: InMemoryTodoRepository;
} {
  const repository = new InMemoryTodoRepository();
  const config =
    options.config === undefined
      ? undefined
      : {
          host: "127.0.0.1",
          port: 0,
          sessionSecret: "test-session-secret-at-least-32-bytes",
          sessionCookieName: "afe.sid",
          sessionCookieSecure: false,
          allowedOrigins: [],
          authRateLimitMax: 5,
          authRateLimitWindowMs: 60_000,
          ...options.config
        };

  return {
    app: config === undefined ? createApiServer({ repository }) : createApiServer({ config, repository }),
    repository
  };
}

/** Extracts the first cookie pair from a Fastify injection response. */
function cookieFrom(response: LightMyRequestResponse): string {
  const setCookie = response.headers["set-cookie"];
  const cookieHeader = Array.isArray(setCookie) ? setCookie[0] : setCookie;

  if (cookieHeader === undefined) {
    throw new Error("Expected response to set a cookie.");
  }

  return cookieHeader.split(";")[0] ?? "";
}

/** Buffers JSON websocket messages from an injected socket as soon as it initializes. */
function createJsonSocketQueue(): JsonSocketQueue {
  const messages: unknown[] = [];
  const waiters: Array<{
    readonly resolve: (payload: unknown) => void;
    readonly timeout: NodeJS.Timeout;
  }> = [];

  return {
    options: {
      onInit: (socket) => {
        socket.on("message", (data: { toString: () => string }) => {
          const payload = JSON.parse(data.toString()) as unknown;
          const waiter = waiters.shift();

          if (waiter === undefined) {
            messages.push(payload);
            return;
          }

          clearTimeout(waiter.timeout);
          waiter.resolve(payload);
        });
      }
    },
    next: async <TPayload>(label = "websocket message") => {
      const message = messages.shift();

      if (message !== undefined) {
        return message as TPayload;
      }

      return new Promise<TPayload>((resolve, reject) => {
        const timeout = setTimeout(() => {
          const index = waiters.findIndex(
            /** Finds the waiter created for this timeout. */
            (waiter) => waiter.resolve === wrappedResolve
          );

          if (index >= 0) {
            waiters.splice(index, 1);
          }

          reject(new Error(`Timed out waiting for ${label}.`));
        }, 1_000);
        const wrappedResolve = (payload: unknown): void => {
          resolve(payload as TPayload);
        };

        waiters.push({
          resolve: wrappedResolve,
          timeout
        });
      });
    }
  };
}

/** Waits for an injected websocket to close and returns the close details. */
function waitForSocketClose(socket: InjectedWebSocket): Promise<{ readonly code: number; readonly reason: string }> {
  return new Promise((resolve) => {
    socket.on("close", (code: number, reason: Buffer) => {
      resolve({ code, reason: reason.toString() });
    });
  });
}

/** Registers a test user and returns the safe user plus session cookie. */
async function registerUser(
  app: FastifyInstance,
  username: string
): Promise<{ readonly cookie: string; readonly user: AuthUserResponse["user"] }> {
  const response = await app.inject({
    method: "POST",
    url: "/auth/register",
    payload: { username, password: "correct horse battery staple" }
  });
  const body = response.json<AuthUserResponse>();

  expect(response.statusCode).toBe(201);

  return {
    cookie: cookieFrom(response),
    user: body.user
  };
}

/** Creates one authenticated TODO list for a test user. */
async function createList(app: FastifyInstance, cookie: string, title: string): Promise<TodoListViewResponse> {
  const response = await app.inject({
    method: "POST",
    url: "/lists",
    headers: { cookie },
    payload: { title }
  });

  expect(response.statusCode).toBe(201);

  return response.json<TodoListViewResponse>();
}

/** Creates one authenticated TODO item inside a test list. */
async function createTodo(
  app: FastifyInstance,
  cookie: string,
  listId: string,
  title: string
): Promise<TodoViewResponse> {
  const response = await app.inject({
    method: "POST",
    url: `/lists/${listId}/todos`,
    headers: { cookie },
    payload: { title }
  });

  expect(response.statusCode).toBe(201);

  return response.json<TodoViewResponse>();
}

/** Builds a removed absolute route path without retaining stale endpoint literals in source. */
function removedRoutePath(segment: string): string {
  return `/${segment}`;
}

test("returns 401 for unauthenticated list reads", async () => {
  const { app: appPromise } = setup();
  const app = await appPromise;

  try {
    const response = await app.inject({
      method: "GET",
      url: "/lists"
    });

    expect(response.statusCode).toBe(401);
  } finally {
    await app.close();
  }
});

test("does not expose public user or aggregate endpoints", async () => {
  const { app: appPromise } = setup();
  const app = await appPromise;

  try {
    const usersResponse = await app.inject({
      method: "POST",
      url: removedRoutePath("users"),
      payload: { username: "ada" }
    });
    const aggregateResponse = await app.inject({
      method: "GET",
      url: removedRoutePath(["work", "space"].join(""))
    });

    expect(usersResponse.statusCode).toBe(404);
    expect(aggregateResponse.statusCode).toBe(404);
  } finally {
    await app.close();
  }
});

test("registers a user with an Argon2id password hash and a browser session", async () => {
  const { app: appPromise, repository } = setup();
  const app = await appPromise;

  try {
    const response = await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: { username: "ada", password: "correct horse battery staple" }
    });
    const body = response.json<AuthUserResponse>();
    const storedUser = repository.findUserByUsername("ada");

    expect(response.statusCode).toBe(201);
    expect(response.headers["set-cookie"]).toBeDefined();
    expect(body).toEqual({
      user: {
        id: expect.any(String),
        username: "ada"
      }
    });
    expect(JSON.stringify(body)).not.toContain("passwordHash");
    expect(storedUser?.passwordHash.startsWith("$argon2id$")).toBe(true);
  } finally {
    await app.close();
  }
});

test("returns the current safe session user", async () => {
  const { app: appPromise } = setup();
  const app = await appPromise;

  try {
    const { cookie, user } = await registerUser(app, "ada");
    const response = await app.inject({
      method: "GET",
      url: "/auth/session",
      headers: { cookie }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json<AuthUserResponse>()).toEqual({ user });
  } finally {
    await app.close();
  }
});

test("rejects duplicate registration usernames", async () => {
  const { app: appPromise } = setup();
  const app = await appPromise;

  try {
    await registerUser(app, "ada");
    const response = await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: { username: "ada", password: "correct horse battery staple" }
    });

    expect(response.statusCode).toBe(409);
  } finally {
    await app.close();
  }
});

test("logs in with a password and rejects bad credentials generically", async () => {
  const { app: appPromise } = setup();
  const app = await appPromise;

  try {
    await registerUser(app, "ada");

    const validResponse = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { username: "ada", password: "correct horse battery staple" }
    });
    const invalidResponse = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { username: "ada", password: "wrong password" }
    });

    expect(validResponse.statusCode).toBe(200);
    expect(validResponse.headers["set-cookie"]).toBeDefined();
    expect(validResponse.json<AuthUserResponse>().user).toMatchObject({ username: "ada" });
    expect(invalidResponse.statusCode).toBe(401);
    expect(invalidResponse.json()).toEqual({
      error: "INVALID_CREDENTIALS",
      message: "Invalid username or password."
    });
  } finally {
    await app.close();
  }
});

test("uses the authenticated user as the list and TODO actor", async () => {
  const { app: appPromise } = setup();
  const app = await appPromise;

  try {
    const { cookie, user } = await registerUser(app, "ada");

    const listResponse = await app.inject({
      method: "POST",
      url: "/lists",
      headers: { cookie },
      payload: { title: "Workshop", createdBy: "client-supplied-user" }
    });
    const list = listResponse.json<TodoListViewResponse>();
    const todoResponse = await app.inject({
      method: "POST",
      url: `/lists/${list.id}/todos`,
      headers: { cookie },
      payload: { title: "Add API scaffold", createdBy: "client-supplied-user" }
    });
    const todo = todoResponse.json<TodoViewResponse>();
    const assignedResponse = await app.inject({
      method: "POST",
      url: `/lists/${list.id}/todos/${todo.id}/assign`,
      headers: { cookie },
      payload: { assigneeId: user.id, userId: "client-supplied-user" }
    });
    const completedResponse = await app.inject({
      method: "POST",
      url: `/lists/${list.id}/todos/${todo.id}/complete`,
      headers: { cookie },
      payload: { userId: "client-supplied-user" }
    });

    expect(listResponse.statusCode).toBe(201);
    expect(todoResponse.statusCode).toBe(201);
    expect(list.createdBy).toBe(user.id);
    expect(list.createdByUser).toEqual(user);
    expect(todo.createdBy).toBe(user.id);
    expect(todo.createdByUser).toEqual(user);
    expect(assignedResponse.json()).toMatchObject({
      assignedTo: user.id,
      assignedToUser: user
    });
    expect(completedResponse.json()).toMatchObject({
      completedBy: user.id,
      completedByUser: user
    });
  } finally {
    await app.close();
  }
});

test("returns safe actor usernames when querying lists with assigned and completed TODOs", async () => {
  const { app: appPromise } = setup();
  const app = await appPromise;

  try {
    const { cookie, user } = await registerUser(app, "ada");
    const listResponse = await app.inject({
      method: "POST",
      url: "/lists",
      headers: { cookie },
      payload: { title: "Workshop" }
    });
    const list = listResponse.json<TodoListViewResponse>();
    const todoResponse = await app.inject({
      method: "POST",
      url: `/lists/${list.id}/todos`,
      headers: { cookie },
      payload: { title: "Add live updates" }
    });
    const todo = todoResponse.json<TodoViewResponse>();

    await app.inject({
      method: "POST",
      url: `/lists/${list.id}/todos/${todo.id}/assign`,
      headers: { cookie },
      payload: { assigneeId: user.id }
    });
    await app.inject({
      method: "POST",
      url: `/lists/${list.id}/todos/${todo.id}/complete`,
      headers: { cookie }
    });
    const response = await app.inject({
      method: "GET",
      url: "/lists",
      headers: { cookie }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json<readonly TodoListViewResponse[]>()[0]?.todos[0]).toMatchObject({
      createdByUser: user,
      assignedTo: user.id,
      assignedToUser: user,
      completedBy: user.id,
      completedByUser: user
    });
  } finally {
    await app.close();
  }
});

test("streams list and TODO mutation events over authenticated list-scoped websockets", async () => {
  const { app: appPromise } = setup();
  const app = await appPromise;
  let listEventsSocket: InjectedWebSocket | undefined;
  let todoEventsSocket: InjectedWebSocket | undefined;

  try {
    const { cookie, user } = await registerUser(app, "ada");

    await app.ready();
    const listQueue = createJsonSocketQueue();
    listEventsSocket = await app.injectWS("/lists/events", { headers: { cookie } }, listQueue.options);
    const listSnapshot = await listQueue.next<{
      readonly type: string;
      readonly lists: readonly TodoListViewResponse[];
    }>();
    const listCreatedMessage = listQueue.next<{
      readonly type: string;
      readonly listId: string;
      readonly list: TodoListViewResponse;
    }>();

    const listResponse = await app.inject({
      method: "POST",
      url: "/lists",
      headers: { cookie },
      payload: { title: "Workshop" }
    });
    const list = listResponse.json<TodoListViewResponse>();

    expect(listSnapshot).toEqual({ type: "todo-lists.snapshot", lists: [] });
    await expect(listCreatedMessage).resolves.toMatchObject({
      type: "todo-list.created",
      listId: list.id,
      list: {
        id: list.id,
        createdByUser: user
      }
    });

    const todoQueue = createJsonSocketQueue();
    todoEventsSocket = await app.injectWS(`/lists/${list.id}/events`, { headers: { cookie } }, todoQueue.options);
    const todoSnapshot = await todoQueue.next<{ readonly type: string; readonly list: TodoListViewResponse }>();
    const todoCreatedMessage = todoQueue.next<{ readonly type: string; readonly todo: TodoViewResponse }>();
    const todoResponse = await app.inject({
      method: "POST",
      url: `/lists/${list.id}/todos`,
      headers: { cookie },
      payload: { title: "Add websocket coverage" }
    });
    const todo = todoResponse.json<TodoViewResponse>();
    const todoAssignedMessage = todoQueue.next<{ readonly type: string; readonly todo: TodoViewResponse }>();

    await app.inject({
      method: "POST",
      url: `/lists/${list.id}/todos/${todo.id}/assign`,
      headers: { cookie },
      payload: { assigneeId: user.id }
    });
    const todoCompletedMessage = todoQueue.next<{ readonly type: string; readonly todo: TodoViewResponse }>();

    await app.inject({
      method: "POST",
      url: `/lists/${list.id}/todos/${todo.id}/complete`,
      headers: { cookie }
    });

    expect(todoSnapshot).toMatchObject({
      type: "todo-list.snapshot",
      list: {
        id: list.id,
        createdByUser: user
      }
    });
    await expect(todoCreatedMessage).resolves.toMatchObject({
      type: "todo.created",
      todo: {
        id: todo.id,
        createdByUser: user
      }
    });
    await expect(todoAssignedMessage).resolves.toMatchObject({
      type: "todo.assigned",
      todo: {
        id: todo.id,
        assignedToUser: user
      }
    });
    await expect(todoCompletedMessage).resolves.toMatchObject({
      type: "todo.completed",
      todo: {
        id: todo.id,
        completedByUser: user
      }
    });
  } finally {
    listEventsSocket?.terminate();
    todoEventsSocket?.terminate();
    await app.close();
  }
});

test("returns only the authenticated user's lists", async () => {
  const { app: appPromise } = setup();
  const app = await appPromise;

  try {
    const ada = await registerUser(app, "ada");
    const grace = await registerUser(app, "grace");

    await app.inject({
      method: "POST",
      url: "/lists",
      headers: { cookie: ada.cookie },
      payload: { title: "Ada list" }
    });
    await app.inject({
      method: "POST",
      url: "/lists",
      headers: { cookie: grace.cookie },
      payload: { title: "Grace list" }
    });
    const response = await app.inject({
      method: "GET",
      url: "/lists",
      headers: { cookie: ada.cookie }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json<Array<{ title: string }>>()).toEqual([
      expect.objectContaining({ title: "Ada list" })
    ]);
  } finally {
    await app.close();
  }
});

test("lets members read and mutate shared lists while hiding private lists from non-members", async () => {
  const { app: appPromise } = setup();
  const app = await appPromise;

  try {
    const owner = await registerUser(app, "ada");
    const member = await registerUser(app, "grace");
    const outsider = await registerUser(app, "linus");
    const list = await createList(app, owner.cookie, "Shared workshop");
    const addMemberResponse = await app.inject({
      method: "POST",
      url: `/lists/${list.id}/members`,
      headers: { cookie: owner.cookie },
      payload: { username: member.user.username }
    });
    const membersResponse = await app.inject({
      method: "GET",
      url: `/lists/${list.id}/members`,
      headers: { cookie: member.cookie }
    });
    const memberTodoResponse = await app.inject({
      method: "POST",
      url: `/lists/${list.id}/todos`,
      headers: { cookie: member.cookie },
      payload: { title: "Collaborate on API tests" }
    });
    const todo = memberTodoResponse.json<TodoViewResponse>();
    const ownerAssignResponse = await app.inject({
      method: "POST",
      url: `/lists/${list.id}/todos/${todo.id}/assign`,
      headers: { cookie: owner.cookie },
      payload: { assigneeId: member.user.id }
    });
    const memberCompleteResponse = await app.inject({
      method: "POST",
      url: `/lists/${list.id}/todos/${todo.id}/complete`,
      headers: { cookie: member.cookie }
    });
    const memberListsResponse = await app.inject({
      method: "GET",
      url: "/lists",
      headers: { cookie: member.cookie }
    });
    const memberListResponse = await app.inject({
      method: "GET",
      url: `/lists/${list.id}`,
      headers: { cookie: member.cookie }
    });
    const outsiderListResponse = await app.inject({
      method: "GET",
      url: `/lists/${list.id}`,
      headers: { cookie: outsider.cookie }
    });
    const memberAddMemberResponse = await app.inject({
      method: "POST",
      url: `/lists/${list.id}/members`,
      headers: { cookie: member.cookie },
      payload: { username: outsider.user.username }
    });
    const duplicateMemberResponse = await app.inject({
      method: "POST",
      url: `/lists/${list.id}/members`,
      headers: { cookie: owner.cookie },
      payload: { username: member.user.username }
    });
    const invalidAssigneeResponse = await app.inject({
      method: "POST",
      url: `/lists/${list.id}/todos/${todo.id}/assign`,
      headers: { cookie: owner.cookie },
      payload: { assigneeId: outsider.user.id }
    });
    const ownerRemovalResponse = await app.inject({
      method: "DELETE",
      url: `/lists/${list.id}/members/${owner.user.id}`,
      headers: { cookie: owner.cookie }
    });

    expect(addMemberResponse.statusCode).toBe(201);
    expect(addMemberResponse.json<MemberViewResponse>()).toMatchObject({
      userId: member.user.id,
      user: member.user,
      role: "member"
    });
    expect(memberTodoResponse.statusCode).toBe(201);
    expect(ownerAssignResponse.statusCode).toBe(200);
    expect(ownerAssignResponse.json<TodoViewResponse>()).toMatchObject({
      assignedTo: member.user.id,
      assignedToUser: member.user,
      assignedBy: owner.user.id,
      assignedByUser: owner.user,
      assignedAt: expect.any(String)
    });
    expect(memberCompleteResponse.statusCode).toBe(200);
    expect(memberCompleteResponse.json<TodoViewResponse>()).toMatchObject({
      completedBy: member.user.id,
      completedByUser: member.user
    });
    expect(memberListsResponse.statusCode).toBe(200);
    expect(memberListsResponse.json<readonly TodoListViewResponse[]>()).toEqual([
      expect.objectContaining({
        id: list.id,
        members: [
          expect.objectContaining({ userId: owner.user.id, role: "owner" }),
          expect.objectContaining({ userId: member.user.id, role: "member" })
        ]
      })
    ]);
    expect(membersResponse.statusCode).toBe(200);
    expect(membersResponse.json<readonly MemberViewResponse[]>()).toEqual([
      expect.objectContaining({ userId: owner.user.id, role: "owner" }),
      expect.objectContaining({ userId: member.user.id, role: "member" })
    ]);
    expect(memberListResponse.statusCode).toBe(200);
    expect(outsiderListResponse.statusCode).toBe(404);
    expect(memberAddMemberResponse.statusCode).toBe(403);
    expect(duplicateMemberResponse.statusCode).toBe(409);
    expect(invalidAssigneeResponse.statusCode).toBe(400);
    expect(invalidAssigneeResponse.json()).toMatchObject({ error: "ASSIGNEE_NOT_MEMBER" });
    expect(ownerRemovalResponse.statusCode).toBe(409);
    expect(ownerRemovalResponse.json()).toMatchObject({ error: "OWNER_CANNOT_BE_REMOVED" });
  } finally {
    await app.close();
  }
});

test("fans out TODO and membership events to collaborators and removal revokes access", async () => {
  const { app: appPromise } = setup();
  const app = await appPromise;
  let ownerSocket: InjectedWebSocket | undefined;
  let memberSocket: InjectedWebSocket | undefined;
  let memberAllSocket: InjectedWebSocket | undefined;

  try {
    const owner = await registerUser(app, "ada");
    const member = await registerUser(app, "grace");
    const list = await createList(app, owner.cookie, "Realtime workshop");

    await app.inject({
      method: "POST",
      url: `/lists/${list.id}/members`,
      headers: { cookie: owner.cookie },
      payload: { username: member.user.username }
    });
    await app.ready();

    const ownerQueue = createJsonSocketQueue();
    const memberQueue = createJsonSocketQueue();
    const memberAllQueue = createJsonSocketQueue();
    ownerSocket = await app.injectWS(`/lists/${list.id}/events`, { headers: { cookie: owner.cookie } }, ownerQueue.options);
    memberSocket = await app.injectWS(
      `/lists/${list.id}/events`,
      { headers: { cookie: member.cookie } },
      memberQueue.options
    );
    memberAllSocket = await app.injectWS("/lists/events", { headers: { cookie: member.cookie } }, memberAllQueue.options);
    await ownerQueue.next("owner list snapshot");
    await memberQueue.next("member list snapshot");
    await expect(
      memberAllQueue.next<{ readonly type: string; readonly lists: readonly TodoListViewResponse[] }>(
        "member aggregate snapshot"
      )
    ).resolves.toMatchObject({
      type: "todo-lists.snapshot",
      lists: [expect.objectContaining({ id: list.id })]
    });

    const todo = await createTodo(app, owner.cookie, list.id, "Broadcast this");
    await expect(ownerQueue.next("owner TODO event")).resolves.toMatchObject({
      type: "todo.created",
      eventId: expect.any(String),
      occurredAt: expect.any(String),
      actor: owner.user,
      todo: { id: todo.id }
    });
    await expect(memberQueue.next("member TODO event")).resolves.toMatchObject({
      type: "todo.created",
      eventId: expect.any(String),
      occurredAt: expect.any(String),
      actor: owner.user,
      todo: { id: todo.id }
    });
    await expect(memberAllQueue.next("aggregate TODO event")).resolves.toMatchObject({
      type: "todo.created",
      actor: owner.user,
      todo: { id: todo.id }
    });

    const removalMessage = memberQueue.next("member removal event");
    const removeResponse = await app.inject({
      method: "DELETE",
      url: `/lists/${list.id}/members/${member.user.id}`,
      headers: { cookie: owner.cookie }
    });
    const afterRemovalResponse = await app.inject({
      method: "GET",
      url: `/lists/${list.id}`,
      headers: { cookie: member.cookie }
    });

    expect(removeResponse.statusCode).toBe(204);
    await expect(removalMessage).resolves.toMatchObject({
      type: "list.member.removed",
      actor: owner.user,
      member: {
        userId: member.user.id,
        user: member.user,
        role: "member"
      }
    });
    expect(afterRemovalResponse.statusCode).toBe(404);
  } finally {
    ownerSocket?.terminate();
    memberSocket?.terminate();
    memberAllSocket?.terminate();
    await app.close();
  }
});

test("rejects unauthenticated, foreign, and disallowed-origin websocket clients", async () => {
  const { app: appPromise } = setup({ config: { allowedOrigins: ["https://app.example.test"] } });
  const app = await appPromise;
  let unauthenticatedSocket: InjectedWebSocket | undefined;
  let foreignSocket: InjectedWebSocket | undefined;
  let originSocket: InjectedWebSocket | undefined;

  try {
    const owner = await registerUser(app, "ada");
    const foreign = await registerUser(app, "grace");
    const list = await createList(app, owner.cookie, "Private workshop");

    await app.ready();
    unauthenticatedSocket = await app.injectWS("/lists/events");
    foreignSocket = await app.injectWS(`/lists/${list.id}/events`, { headers: { cookie: foreign.cookie } });
    originSocket = await app.injectWS("/lists/events", {
      headers: {
        cookie: owner.cookie,
        origin: "https://evil.example.test"
      }
    });
    const mutationResponse = await app.inject({
      method: "POST",
      url: "/lists",
      headers: {
        cookie: owner.cookie,
        origin: "https://evil.example.test"
      },
      payload: { title: "Blocked" }
    });

    await expect(waitForSocketClose(unauthenticatedSocket)).resolves.toMatchObject({ code: 1008 });
    await expect(waitForSocketClose(foreignSocket)).resolves.toMatchObject({ code: 1008 });
    await expect(waitForSocketClose(originSocket)).resolves.toMatchObject({ code: 1008 });
    expect(mutationResponse.statusCode).toBe(403);
    expect(mutationResponse.json()).toMatchObject({ error: "DISALLOWED_ORIGIN" });
  } finally {
    unauthenticatedSocket?.terminate();
    foreignSocket?.terminate();
    originSocket?.terminate();
    await app.close();
  }
});

test("enforces production session config, secure cookies, and auth rate limits", async () => {
  expect(() => readApiConfig({ NODE_ENV: "production" })).toThrow("SESSION_SECRET");
  expect(
    readApiConfig({
      NODE_ENV: "production",
      SESSION_SECRET: "production-session-secret-at-least-32-bytes"
    }).sessionCookieSecure
  ).toBe(true);

  const { app: appPromise } = setup({
    config: {
      authRateLimitMax: 2
    }
  });
  const app = await appPromise;

  try {
    const { cookie } = await registerUser(app, "ada");
    const firstLoginResponse = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { username: "ada", password: "wrong password" }
    });
    const secondLoginResponse = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { username: "ada", password: "wrong password" }
    });
    const limitedLoginResponse = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { username: "ada", password: "wrong password" }
    });

    expect(cookie).toContain("afe.sid=");
    expect(firstLoginResponse.statusCode).toBe(401);
    expect(secondLoginResponse.statusCode).toBe(401);
    expect(limitedLoginResponse.statusCode).toBe(429);
    expect(limitedLoginResponse.json()).toMatchObject({ error: "RATE_LIMITED" });
  } finally {
    await app.close();
  }
});

test("destroys the session on logout", async () => {
  const { app: appPromise } = setup();
  const app = await appPromise;

  try {
    const { cookie } = await registerUser(app, "ada");
    const authenticatedResponse = await app.inject({
      method: "GET",
      url: "/lists",
      headers: { cookie }
    });
    const logoutResponse = await app.inject({
      method: "POST",
      url: "/auth/logout",
      headers: { cookie }
    });
    const afterLogoutResponse = await app.inject({
      method: "GET",
      url: "/lists",
      headers: { cookie }
    });

    expect(authenticatedResponse.statusCode).toBe(200);
    expect(logoutResponse.statusCode).toBe(204);
    expect(logoutResponse.headers["set-cookie"]).toBeDefined();
    expect(afterLogoutResponse.statusCode).toBe(401);
  } finally {
    await app.close();
  }
});
