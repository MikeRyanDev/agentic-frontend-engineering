import { expect, test } from "vitest";

import type { TodoListView } from "../api/types";
import {
  getAssignmentOptions,
  getAssigneeLabel,
  getCompleterLabel,
  getGroupedItems,
  getListCounts,
  isListOwner,
  validateSelectedListId
} from "./list-selectors";

const baseList = {
  createdAt: "2026-06-14T10:00:00.000Z",
  createdBy: "user-1",
  createdByUser: {
    id: "user-1",
    username: "mike"
  },
  id: "list-1",
  members: [
    {
      createdAt: "2026-06-14T10:00:00.000Z",
      role: "owner",
      user: {
        id: "user-1",
        username: "mike"
      },
      userId: "user-1"
    },
    {
      createdAt: "2026-06-14T10:01:00.000Z",
      role: "member",
      user: {
        id: "user-2",
        username: "alex"
      },
      userId: "user-2"
    }
  ],
  title: "Launch",
  todos: [
    {
      completedAt: "2026-06-14T10:05:00.000Z",
      completedBy: "user-2",
      completedByUser: {
        id: "user-2",
        username: "alex"
      },
      createdAt: "2026-06-14T10:02:00.000Z",
      createdBy: "user-1",
      createdByUser: {
        id: "user-1",
        username: "mike"
      },
      id: "todo-complete",
      title: "Done"
    },
    {
      createdAt: "2026-06-14T10:04:00.000Z",
      createdBy: "user-1",
      createdByUser: {
        id: "user-1",
        username: "mike"
      },
      id: "todo-newer",
      title: "Newer"
    },
    {
      assignedTo: "missing-user",
      createdAt: "2026-06-14T10:03:00.000Z",
      createdBy: "user-1",
      createdByUser: {
        id: "user-1",
        username: "mike"
      },
      id: "todo-older",
      title: "Older"
    }
  ]
} satisfies TodoListView;

/** Returns a test todo by ID or fails the test with a clear error. */
function getTodoById(list: TodoListView, todoId: string) {
  const todo = list.todos.find((candidate) => candidate.id === todoId);

  if (todo === undefined) {
    throw new Error(`Expected test todo ${todoId} to exist.`);
  }

  return todo;
}

test("list selectors derive counts and owner permissions from canonical list state", () => {
  const counts = getListCounts(baseList);

  expect(counts).toEqual({
    completedItems: 1,
    memberCount: 2,
    openItems: 2,
    totalItems: 3
  });
  expect(isListOwner(baseList, "user-1")).toBe(true);
  expect(isListOwner(baseList, "user-2")).toBe(false);
});

test("list selectors validate selected list IDs against visible lists", () => {
  const selectedListId = validateSelectedListId("list-2", [baseList, { ...baseList, id: "list-2" }]);

  expect(selectedListId).toBe("list-2");
  expect(validateSelectedListId("missing-list", [baseList])).toBeUndefined();
  expect(validateSelectedListId(undefined, [baseList])).toBeUndefined();
});

test("list selectors group open items oldest first and completed items below", () => {
  const groupedItems = getGroupedItems(baseList);

  expect(groupedItems.open.map((todo) => todo.id)).toEqual(["todo-older", "todo-newer"]);
  expect(groupedItems.completed.map((todo) => todo.id)).toEqual(["todo-complete"]);
});

test("list selectors provide display fallbacks for unassigned and former-member users", () => {
  const completedTodo = getTodoById(baseList, "todo-complete");
  const newerTodo = getTodoById(baseList, "todo-newer");
  const olderTodo = getTodoById(baseList, "todo-older");

  expect(getAssigneeLabel(newerTodo)).toBe("Unassigned");
  expect(getAssigneeLabel(olderTodo)).toBe("Former member");
  expect(getCompleterLabel(completedTodo, "user-2")).toBe("You");
});

test("list selectors order assignment options with Assign to me first when applicable", () => {
  const newerTodo = getTodoById(baseList, "todo-newer");

  const options = getAssignmentOptions(baseList, "user-1", newerTodo);

  expect(options.map((option) => [option.userId, option.label])).toEqual([
    ["user-1", "Assign to me"],
    ["user-2", "alex"]
  ]);
});
