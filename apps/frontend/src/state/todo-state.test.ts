import { expect, test } from "vitest";

import type { TodoListView, TodoRealtimeMessage } from "../api/types";
import { applyTodoRealtimeMessage, createTodoListsState } from "./todo-state";

/** Creates a minimal list view for state reducer tests. */
function createList(id: string, title = id): TodoListView {
  return {
    createdAt: "2026-06-14T10:00:00.000Z",
    createdBy: "user-1",
    createdByUser: {
      id: "user-1",
      username: "mike"
    },
    id,
    members: [
      {
        createdAt: "2026-06-14T10:00:00.000Z",
        role: "owner",
        user: {
          id: "user-1",
          username: "mike"
        },
        userId: "user-1"
      }
    ],
    title,
    todos: []
  };
}

test("todo state treats all-lists snapshots as authoritative replacement data", () => {
  const initialState = createTodoListsState([createList("stale-list")]);
  const message = {
    lists: [createList("fresh-list")],
    type: "todo-lists.snapshot"
  } satisfies TodoRealtimeMessage;

  const nextState = applyTodoRealtimeMessage(initialState, message, { currentUserId: "user-1" });

  expect(nextState.lists.map((list) => list.id)).toEqual(["fresh-list"]);
  expect(nextState.needsRefetch).toBe(false);
});

test("todo state signals lost access when a snapshot drops the viewed list", () => {
  const initialState = createTodoListsState([createList("list-1", "Shared list"), createList("list-2", "Errands")]);
  const message = {
    lists: [createList("list-2", "Errands")],
    type: "todo-lists.snapshot"
  } satisfies TodoRealtimeMessage;

  const nextState = applyTodoRealtimeMessage(initialState, message, {
    currentUserId: "user-2",
    viewedListId: "list-1"
  });

  expect(nextState.lists.map((list) => list.id)).toEqual(["list-2"]);
  expect(nextState.lostAccess).toEqual({
    listId: "list-1",
    listTitle: "Shared list",
    removedUserId: "user-2"
  });
});

test("todo state preserves pending lost access across stale snapshots", () => {
  const inaccessibleList = createList("list-1", "Shared list");
  const visibleList = createList("list-2", "Errands");
  const initialState = {
    ...createTodoListsState([visibleList]),
    lostAccess: {
      listId: inaccessibleList.id,
      listTitle: inaccessibleList.title,
      removedUserId: "user-2"
    }
  };
  const allListsSnapshot = {
    lists: [inaccessibleList, visibleList],
    type: "todo-lists.snapshot"
  } satisfies TodoRealtimeMessage;
  const detailSnapshot = {
    list: inaccessibleList,
    type: "todo-list.snapshot"
  } satisfies TodoRealtimeMessage;

  const afterAllListsSnapshot = applyTodoRealtimeMessage(initialState, allListsSnapshot, {
    currentUserId: "user-2",
    viewedListId: inaccessibleList.id
  });
  const afterDetailSnapshot = applyTodoRealtimeMessage(afterAllListsSnapshot, detailSnapshot, {
    currentUserId: "user-2",
    viewedListId: inaccessibleList.id
  });

  expect(afterAllListsSnapshot.lists.map((list) => list.id)).toEqual([visibleList.id]);
  expect(afterDetailSnapshot.lists.map((list) => list.id)).toEqual([visibleList.id]);
  expect(afterDetailSnapshot.lostAccess).toEqual(initialState.lostAccess);
});

test("todo state upserts todo events by domain IDs instead of event IDs", () => {
  const list = createList("list-1");
  const initialState = createTodoListsState([
    {
      ...list,
      todos: [
        {
          createdAt: "2026-06-14T10:01:00.000Z",
          createdBy: "user-1",
          createdByUser: list.createdByUser,
          id: "todo-1",
          title: "Original"
        }
      ]
    }
  ]);
  const message = {
    actor: {
      id: "user-1",
      username: "mike"
    },
    eventId: "event-2",
    listId: "list-1",
    occurredAt: "2026-06-14T10:02:00.000Z",
    todo: {
      assignedTo: "user-1",
      assignedToUser: {
        id: "user-1",
        username: "mike"
      },
      createdAt: "2026-06-14T10:01:00.000Z",
      createdBy: "user-1",
      createdByUser: list.createdByUser,
      id: "todo-1",
      title: "Updated"
    },
    type: "todo.assigned"
  } satisfies TodoRealtimeMessage;

  const nextState = applyTodoRealtimeMessage(initialState, message, { currentUserId: "user-1" });

  expect(nextState.lists[0]?.todos).toHaveLength(1);
  expect(nextState.lists[0]?.todos[0]).toMatchObject({
    assignedTo: "user-1",
    title: "Updated"
  });
});

test("todo state signals refetch when partial all-list events target unknown lists", () => {
  const initialState = createTodoListsState([]);
  const message = {
    actor: {
      id: "user-1",
      username: "mike"
    },
    eventId: "event-1",
    listId: "unknown-list",
    member: {
      createdAt: "2026-06-14T10:02:00.000Z",
      role: "member",
      user: {
        id: "user-2",
        username: "alex"
      },
      userId: "user-2"
    },
    occurredAt: "2026-06-14T10:02:00.000Z",
    type: "list.member.added"
  } satisfies TodoRealtimeMessage;

  const nextState = applyTodoRealtimeMessage(initialState, message, { currentUserId: "user-1" });

  expect(nextState.needsRefetch).toBe(true);
});

test("todo state removes lists and exposes lost-access signal when current user is removed", () => {
  const list = createList("list-1", "Shared list");
  const initialState = createTodoListsState([
    {
      ...list,
      members: [
        ...list.members,
        {
          createdAt: "2026-06-14T10:01:00.000Z",
          role: "member",
          user: {
            id: "user-2",
            username: "alex"
          },
          userId: "user-2"
        }
      ]
    }
  ]);
  const message = {
    actor: {
      id: "user-1",
      username: "mike"
    },
    eventId: "event-3",
    listId: "list-1",
    member: {
      createdAt: "2026-06-14T10:01:00.000Z",
      role: "member",
      user: {
        id: "user-2",
        username: "alex"
      },
      userId: "user-2"
    },
    occurredAt: "2026-06-14T10:03:00.000Z",
    type: "list.member.removed"
  } satisfies TodoRealtimeMessage;

  const nextState = applyTodoRealtimeMessage(initialState, message, { currentUserId: "user-2" });

  expect(nextState.lists).toEqual([]);
  expect(nextState.lostAccess).toEqual({
    listId: "list-1",
    listTitle: "Shared list",
    removedUserId: "user-2"
  });
});
