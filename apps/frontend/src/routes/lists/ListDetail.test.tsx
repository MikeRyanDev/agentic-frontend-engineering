import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";

import type { ListMemberView, TodoItemView, TodoListView, TodoRealtimeMessage } from "../../api/types.js";
import { App } from "../../App.js";

const owner = {
  id: "user-1",
  username: "ada"
};

const collaborator = {
  id: "user-2",
  username: "grace"
};

const newMember = {
  id: "user-3",
  username: "linus"
};

let testWebSockets: TestWebSocket[] = [];

/** Provides a controllable WebSocket implementation for route integration tests. */
class TestWebSocket {
  public onclose: (() => void) | null = null;
  public onerror: (() => void) | null = null;
  public onmessage: ((event: MessageEvent<string>) => void) | null = null;
  public onopen: (() => void) | null = null;

  /** Records the created socket so tests can emit realtime messages. */
  public constructor(public readonly url: string) {
    testWebSockets.push(this);
  }

  /** Closes the test socket without reconnecting. */
  public close(): void {
    this.onclose = null;
  }

  /** Emits one server-originated realtime message to the app. */
  public emitMessage(message: TodoRealtimeMessage): void {
    this.onmessage?.(new MessageEvent("message", { data: JSON.stringify(message) }));
  }
}

/** Restores browser globals and route state after an app integration test. */
function teardownAppTest(): void {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.stubGlobal("WebSocket", undefined);
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
  testWebSockets = [];
}

/** Creates one list member view for tests. */
function createMember(user: typeof owner, role: ListMemberView["role"]): ListMemberView {
  return {
    createdAt: "2026-06-14T10:00:00.000Z",
    role,
    user,
    userId: user.id
  };
}

/** Creates one todo item view for tests. */
function createTodo(overrides: Partial<TodoItemView> = {}): TodoItemView {
  return {
    createdAt: "2026-06-14T10:01:00.000Z",
    createdBy: owner.id,
    createdByUser: owner,
    id: "todo-1",
    title: "Buy milk",
    ...overrides
  };
}

/** Creates the shared list fixture used by route interaction tests. */
function createList(overrides: Partial<TodoListView> = {}): TodoListView {
  return {
    createdAt: "2026-06-14T10:00:00.000Z",
    createdBy: owner.id,
    createdByUser: owner,
    id: "list-1",
    members: [createMember(owner, "owner"), createMember(collaborator, "member")],
    title: "Groceries",
    todos: [createTodo()],
    ...overrides
  };
}

/** Creates a JSON response for the mocked same-origin API. */
function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

/** Installs a fetch mock that maps method/path pairs to response queues. */
function installFetchMock(routes: Record<string, Response[]>): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = typeof input === "string" ? input : input instanceof URL ? input.pathname : input.url;
      const method = init?.method ?? "GET";
      const responses = routes[`${method} ${path}`] ?? [];
      const response = responses.shift();

      if (response === undefined) {
        return jsonResponse(500, {
          error: "TEST_ROUTE_MISSING",
          message: `No test response for ${method} ${path}.`
        });
      }

      return response.clone();
    })
  );
}

/** Installs the controllable WebSocket mock used by realtime route tests. */
function installRealtimeMock(): TestWebSocket[] {
  testWebSockets = [];
  vi.stubGlobal("WebSocket", TestWebSocket);

  return testWebSockets;
}

/** Installs the mobile viewport breakpoint for responsive route tests. */
function installMobileViewport(): void {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      addEventListener: vi.fn(),
      addListener: vi.fn(),
      dispatchEvent: vi.fn(),
      matches: true,
      media: query,
      onchange: null,
      removeEventListener: vi.fn(),
      removeListener: vi.fn()
    }))
  );
}

test("list detail supports assignment, completion, and owner member management by role and name", async () => {
  teardownAppTest();
  window.history.pushState(null, "", "/lists/list-1");
  const assignedTodo = createTodo({
    assignedBy: owner.id,
    assignedByUser: owner,
    assignedAt: "2026-06-14T10:03:00.000Z",
    assignedTo: owner.id,
    assignedToUser: owner
  });
  const completedTodo = {
    ...assignedTodo,
    completedAt: "2026-06-14T10:04:00.000Z",
    completedBy: owner.id,
    completedByUser: owner
  };
  const initialList = createList();
  installFetchMock({
    "GET /auth/session": [
      jsonResponse(200, {
        user: owner
      })
    ],
    "GET /lists": [jsonResponse(200, [initialList])],
    "POST /lists/list-1/members": [jsonResponse(201, createMember(newMember, "member"))],
    "DELETE /lists/list-1/members/user-3": [new Response(null, { status: 204 })],
    "POST /lists/list-1/todos/todo-1/assign": [jsonResponse(200, assignedTodo)],
    "POST /lists/list-1/todos/todo-1/complete": [jsonResponse(200, completedTodo)]
  });
  const user = userEvent.setup();

  render(<App />);
  expect(await screen.findByRole("heading", { name: "Groceries" })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: 'Assign "Buy milk"' }));
  await user.click(await screen.findByRole("button", { name: "Assign to me" }));

  expect(await screen.findByRole("button", { name: 'Assign "Buy milk" to You' })).toBeInTheDocument();

  await user.click(screen.getByRole("checkbox", { name: 'Mark "Buy milk" complete' }));

  expect(await screen.findByRole("checkbox", { name: '"Buy milk" is complete' })).toBeDisabled();
  expect(screen.getByText("Completed by You")).toBeInTheDocument();

  await user.type(screen.getByLabelText("Collaborator username"), "linus");
  await user.click(screen.getByRole("button", { name: "Add collaborator" }));

  expect(await screen.findByText("linus")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Remove linus from Groceries" }));

  const dialog = await screen.findByRole("dialog", { name: "Remove collaborator" });
  expect(within(dialog).getByText("Remove linus from Groceries?")).toBeInTheDocument();

  await user.click(within(dialog).getByRole("button", { name: "Remove collaborator" }));

  await waitFor(() => expect(screen.queryByText("linus")).not.toBeInTheDocument());
  expect(screen.queryByRole("dialog", { name: "Remove collaborator" })).not.toBeInTheDocument();
});

test("lost access moves the user out of missing list detail and preserves the status message", async () => {
  teardownAppTest();
  window.history.pushState(null, "", "/lists/list-1");
  const sockets = installRealtimeMock();
  installFetchMock({
    "GET /auth/session": [
      jsonResponse(200, {
        user: collaborator
      })
    ],
    "GET /lists": [jsonResponse(200, [createList(), createList({ id: "list-2", title: "Errands" })])]
  });

  render(<App />);
  expect(await screen.findByRole("heading", { name: "Groceries" })).toBeInTheDocument();

  await waitFor(() => expect(sockets.some((socket) => socket.url.endsWith("/lists/events"))).toBe(true));
  const allListsSocket = sockets.find((socket) => socket.url.endsWith("/lists/events"));

  if (allListsSocket === undefined) {
    throw new Error("Expected all-lists realtime socket.");
  }

  allListsSocket.emitMessage({
    actor: owner,
    eventId: "event-1",
    listId: "list-1",
    member: createMember(collaborator, "member"),
    occurredAt: "2026-06-14T10:05:00.000Z",
    type: "list.member.removed"
  });

  expect(await screen.findByText("You no longer have access to that list")).toBeInTheDocument();
  expect(await screen.findByRole("heading", { name: "Errands" })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "List unavailable" })).not.toBeInTheDocument();
  expect(window.location.pathname).toBe("/lists/list-2");
});

test("lost access is detected when an all-lists snapshot drops the current detail list", async () => {
  teardownAppTest();
  window.history.pushState(null, "", "/lists/list-1");
  const sockets = installRealtimeMock();
  installFetchMock({
    "GET /auth/session": [
      jsonResponse(200, {
        user: collaborator
      })
    ],
    "GET /lists": [jsonResponse(200, [createList(), createList({ id: "list-2", title: "Errands" })])]
  });

  render(<App />);
  expect(await screen.findByRole("heading", { name: "Groceries" })).toBeInTheDocument();

  await waitFor(() => expect(sockets.some((socket) => socket.url.endsWith("/lists/events"))).toBe(true));
  const allListsSocket = sockets.find((socket) => socket.url.endsWith("/lists/events"));

  if (allListsSocket === undefined) {
    throw new Error("Expected all-lists realtime socket.");
  }

  allListsSocket.emitMessage({
    lists: [createList({ id: "list-2", title: "Errands" })],
    type: "todo-lists.snapshot"
  });

  expect(await screen.findByText("You no longer have access to that list")).toBeInTheDocument();
  expect(await screen.findByRole("heading", { name: "Errands" })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "List unavailable" })).not.toBeInTheDocument();
  expect(window.location.pathname).toBe("/lists/list-2");
});

test("remove confirmation traps focus, closes with Escape, and restores focus to the opener", async () => {
  teardownAppTest();
  window.history.pushState(null, "", "/lists/list-1");
  installFetchMock({
    "GET /auth/session": [
      jsonResponse(200, {
        user: owner
      })
    ],
    "GET /lists": [jsonResponse(200, [createList()])]
  });
  const user = userEvent.setup();

  render(<App />);
  expect(await screen.findByRole("heading", { name: "Groceries" })).toBeInTheDocument();

  const removeButton = screen.getByRole("button", { name: "Remove grace from Groceries" });
  await user.click(removeButton);

  const dialog = await screen.findByRole("dialog", { name: "Remove collaborator" });
  const cancelButton = within(dialog).getByRole("button", { name: "Cancel" });
  const confirmButton = within(dialog).getByRole("button", { name: "Remove collaborator" });

  expect(cancelButton).toHaveFocus();

  await user.keyboard("{Shift>}{Tab}{/Shift}");

  expect(confirmButton).toHaveFocus();

  await user.keyboard("{Tab}");

  expect(cancelButton).toHaveFocus();

  await user.keyboard("{Escape}");

  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Remove collaborator" })).not.toBeInTheDocument());
  expect(removeButton).toHaveFocus();
});

test("mobile members dialog traps focus, closes with Escape, and restores focus to the opener", async () => {
  teardownAppTest();
  window.history.pushState(null, "", "/lists/list-1");
  installMobileViewport();
  installFetchMock({
    "GET /auth/session": [
      jsonResponse(200, {
        user: owner
      })
    ],
    "GET /lists": [jsonResponse(200, [createList()])]
  });
  const user = userEvent.setup();

  render(<App />);
  expect(await screen.findByRole("heading", { name: "Groceries" })).toBeInTheDocument();

  const membersButton = screen.getByRole("button", { name: "Members" });
  await user.click(membersButton);

  const dialog = await screen.findByRole("dialog", { name: "Members" });
  const closeButton = within(dialog).getByRole("button", { name: "Close" });
  const addButton = within(dialog).getByRole("button", { name: "Add collaborator" });

  expect(closeButton).toHaveFocus();

  await user.keyboard("{Shift>}{Tab}{/Shift}");

  expect(addButton).toHaveFocus();

  await user.keyboard("{Tab}");

  expect(closeButton).toHaveFocus();

  await user.keyboard("{Escape}");

  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Members" })).not.toBeInTheDocument());
  expect(membersButton).toHaveFocus();
});
