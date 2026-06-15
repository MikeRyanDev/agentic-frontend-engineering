import { expect, test } from "vitest";

import {
  addListMember,
  addTodoItem,
  assignTodoItem,
  canManageMembers,
  canMutateTodos,
  canReadList,
  completeTodoItem,
  createInitialTodoState,
  createTodoList,
  createUser,
  DomainError,
  findUserByUsername,
  getTodoListForUser,
  listMemberIds,
  listTodoLists,
  listTodoListsForUser,
  removeListMember
} from "./logic.js";
import type { TodoId, TodoListId, TodoState, UserId } from "./types.js";

test(
  "creates owner membership with list visibility permissions",
  /** Verifies list creation initializes the owner ACL and read helpers. */
  () => {
  const userId = "user-1" as UserId;
  const listId = "list-1" as TodoListId;
  const createdAt = "2026-06-13T00:00:00.000Z";

  const withUser = createUser(createInitialTodoState(), {
    id: userId,
    username: " ada ",
    passwordHash: "$argon2id$hash",
    now: createdAt
  });
  const withList = createTodoList(withUser, {
    id: listId,
    title: "Workshop prep",
    createdBy: userId,
    now: createdAt
  });

  expect(withList.lists[listId]?.memberships).toEqual([
    {
      listId,
      userId,
      role: "owner",
      createdAt
    }
  ]);
  expect(listMemberIds(withList.lists[listId] ?? fail("list missing"))).toEqual([userId]);
  expect(canReadList(withList.lists[listId] ?? fail("list missing"), userId)).toBe(true);
  expect(canMutateTodos(withList.lists[listId] ?? fail("list missing"), userId)).toBe(true);
  expect(canManageMembers(withList.lists[listId] ?? fail("list missing"), userId)).toBe(true);
  expect(listTodoListsForUser(withList, userId).map((list) => list.id)).toEqual([listId]);
}
);

test(
  "lets any list member create, assign, and complete TODOs",
  /** Verifies TODO mutations are member-scoped and assignment preserves actor audit fields. */
  () => {
  const ownerId = "user-1" as UserId;
  const memberId = "user-2" as UserId;
  const listId = "list-1" as TodoListId;
  const todoId = "todo-1" as TodoId;
  const createdAt = "2026-06-13T00:00:00.000Z";
  const assignedAt = "2026-06-13T00:01:00.000Z";

  const withList = createListWithUsers({
    listId,
    ownerId,
    memberId,
    now: createdAt
  });
  const withTodo = addTodoItem(withList, {
    id: todoId,
    listId,
    title: "Write collaboration tests",
    createdBy: memberId,
    now: createdAt
  });
  const assigned = assignTodoItem(withTodo, {
    listId,
    todoId,
    actorId: memberId,
    assigneeId: ownerId,
    now: assignedAt
  });
  const completed = completeTodoItem(assigned, {
    listId,
    todoId,
    completedBy: ownerId,
    now: "2026-06-13T00:02:00.000Z"
  });

  expect(completed.lists[listId]?.todos[0]).toMatchObject({
    createdBy: memberId,
    assignedTo: ownerId,
    assignedBy: memberId,
    assignedAt,
    completedBy: ownerId,
    completedAt: "2026-06-13T00:02:00.000Z"
  });
  expect(withTodo.lists[listId]?.todos[0]?.assignedTo).toBeUndefined();
}
);

test(
  "lists and retrieves lists visible to members",
  /** Verifies list reads include direct members but exclude non-members. */
  () => {
  const now = "2026-06-13T00:00:00.000Z";
  const ownerId = "user-1" as UserId;
  const memberId = "user-2" as UserId;
  const outsiderId = "user-3" as UserId;
  const listId = "list-1" as TodoListId;
  const state = addUser(
    createListWithUsers({
      listId,
      ownerId,
      memberId,
      now
    }),
    outsiderId,
    "linus",
    now
  );

  expect(getTodoListForUser(state, listId, memberId).id).toBe(listId);
  expect(listTodoListsForUser(state, memberId).map((list) => list.id)).toEqual([listId]);
  expect(listTodoListsForUser(state, outsiderId)).toEqual([]);
  expectDomainError(() => getTodoListForUser(state, listId, outsiderId), "FORBIDDEN");
}
);

test(
  "rejects TODO mutations by non-members",
  /** Verifies mutation authorization is stricter than user existence. */
  () => {
  const ownerId = "user-1" as UserId;
  const outsiderId = "user-2" as UserId;
  const listId = "list-1" as TodoListId;
  const todoId = "todo-1" as TodoId;
  const now = "2026-06-13T00:00:00.000Z";
  const state = addUser(createListWithOwner(ownerId, listId, now), outsiderId, "grace", now);

  expectDomainError(
    () =>
      addTodoItem(state, {
        id: todoId,
        listId,
        title: "Impossible",
        createdBy: outsiderId,
        now
      }),
    "FORBIDDEN"
  );
}
);

test(
  "lets only owners add and remove list members",
  /** Verifies direct member management operations and role-based authorization. */
  () => {
  const ownerId = "user-1" as UserId;
  const memberId = "user-2" as UserId;
  const secondMemberId = "user-3" as UserId;
  const listId = "list-1" as TodoListId;
  const now = "2026-06-13T00:00:00.000Z";
  const withUsers = addUser(
    addUser(createListWithOwner(ownerId, listId, now), memberId, "grace", now),
    secondMemberId,
    "linus",
    now
  );
  const withMember = addListMember(withUsers, {
    listId,
    actorId: ownerId,
    userId: memberId,
    now
  });
  const withSecondMember = addListMember(withMember, {
    listId,
    actorId: ownerId,
    userId: secondMemberId,
    now: "2026-06-13T00:01:00.000Z"
  });
  const withoutSecondMember = removeListMember(withSecondMember, {
    listId,
    actorId: ownerId,
    userId: secondMemberId
  });

  expect(listMemberIds(withMember.lists[listId] ?? fail("list missing"))).toEqual([ownerId, memberId]);
  expect(listMemberIds(withoutSecondMember.lists[listId] ?? fail("list missing"))).toEqual([ownerId, memberId]);
  expectDomainError(
    () =>
      addListMember(withMember, {
        listId,
        actorId: memberId,
        userId: secondMemberId,
        now
      }),
    "FORBIDDEN"
  );
  expectDomainError(
    () =>
      addListMember(withMember, {
        listId,
        actorId: ownerId,
        userId: memberId,
        now
      }),
    "MEMBER_ALREADY_EXISTS"
  );
  expectDomainError(
    () =>
      removeListMember(withMember, {
        listId,
        actorId: ownerId,
        userId: ownerId
      }),
    "OWNER_CANNOT_BE_REMOVED"
  );
}
);

test(
  "rejects assignment to a non-member",
  /** Verifies assignees must be visible collaborators on the target list. */
  () => {
  const ownerId = "user-1" as UserId;
  const outsiderId = "user-2" as UserId;
  const listId = "list-1" as TodoListId;
  const todoId = "todo-1" as TodoId;
  const now = "2026-06-13T00:00:00.000Z";
  const withOutsider = addUser(createListWithOwner(ownerId, listId, now), outsiderId, "grace", now);
  const withTodo = addTodoItem(withOutsider, {
    id: todoId,
    listId,
    title: "Write starter API tests",
    createdBy: ownerId,
    now
  });

  expectDomainError(
    () =>
      assignTodoItem(withTodo, {
        listId,
        todoId,
        actorId: ownerId,
        assigneeId: outsiderId,
        now
      }),
    "ASSIGNEE_NOT_MEMBER"
  );
}
);

test(
  "rejects assigning completed TODOs",
  /** Verifies assignment preserves the existing completed-item invariant. */
  () => {
  const ownerId = "user-1" as UserId;
  const memberId = "user-2" as UserId;
  const listId = "list-1" as TodoListId;
  const todoId = "todo-1" as TodoId;
  const now = "2026-06-13T00:00:00.000Z";
  const withTodo = addTodoItem(
    createListWithUsers({
      listId,
      ownerId,
      memberId,
      now
    }),
    {
      id: todoId,
      listId,
      title: "Write starter API tests",
      createdBy: ownerId,
      now
    }
  );
  const completed = completeTodoItem(withTodo, {
    listId,
    todoId,
    completedBy: memberId,
    now: "2026-06-13T00:01:00.000Z"
  });

  expectDomainError(
    () =>
      assignTodoItem(completed, {
        listId,
        todoId,
        actorId: ownerId,
        assigneeId: memberId,
        now: "2026-06-13T00:02:00.000Z"
      }),
    "TODO_ALREADY_COMPLETE"
  );
}
);

test(
  "rejects TODOs created by unknown users",
  /** Verifies TODO creation still requires a known user before membership checks. */
  () => {
  const listId = "list-1" as TodoListId;
  const userId = "user-1" as UserId;
  const unknownUserId = "user-2" as UserId;
  const todoId = "todo-1" as TodoId;
  const now = "2026-06-13T00:00:00.000Z";
  const state = createListWithOwner(userId, listId, now);

  expectDomainError(
    () =>
      addTodoItem(state, {
        id: todoId,
        listId,
        title: "Impossible",
        createdBy: unknownUserId,
        now
      }),
    "USER_NOT_FOUND"
  );
}
);

test(
  "rejects duplicate usernames",
  /** Verifies username uniqueness is still enforced with the expected error code. */
  () => {
  const now = "2026-06-13T00:00:00.000Z";
  const state = createUser(createInitialTodoState(), {
    id: "user-1" as UserId,
    username: "Ada",
    passwordHash: "$argon2id$hash-1",
    now
  });

  expect(() =>
    createUser(state, {
      id: "user-2" as UserId,
      username: "Ada",
    passwordHash: "$argon2id$hash-2",
    now
    })
  ).toThrow(DomainError);
  expectDomainError(
    () =>
      createUser(state, {
        id: "user-2" as UserId,
        username: "Ada",
        passwordHash: "$argon2id$hash-2",
        now
      }),
    "USERNAME_EXISTS"
  );
}
);

test(
  "returns visible lists in creation order",
  /** Verifies membership-based list filtering keeps stable ordering. */
  () => {
  const now = "2026-06-13T00:00:00.000Z";
  const adaId = "user-1" as UserId;
  const graceId = "user-2" as UserId;
  const withUsers = createUser(
    createUser(createInitialTodoState(), {
      id: adaId,
      username: "ada",
      passwordHash: "$argon2id$hash-1",
      now
    }),
    {
      id: graceId,
      username: "grace",
      passwordHash: "$argon2id$hash-2",
      now
    }
  );
  const withAdaList = createTodoList(withUsers, {
    id: "list-1" as TodoListId,
    title: "Ada list",
    createdBy: adaId,
    now
  });
  const withGraceList = createTodoList(withAdaList, {
    id: "list-2" as TodoListId,
    title: "Grace list",
    createdBy: graceId,
    now: "2026-06-13T00:01:00.000Z"
  });
  const sharedAdaList = addListMember(withGraceList, {
    listId: "list-1" as TodoListId,
    actorId: adaId,
    userId: graceId,
    now: "2026-06-13T00:02:00.000Z"
  });

  expect(listTodoLists(sharedAdaList).map((list) => list.title)).toEqual(["Ada list", "Grace list"]);
  expect(listTodoListsForUser(sharedAdaList, graceId).map((list) => list.title)).toEqual([
    "Ada list",
    "Grace list"
  ]);
}
);

test(
  "finds users by normalized username",
  /** Verifies username lookup keeps its existing normalization behavior. */
  () => {
  const state = createUser(createInitialTodoState(), {
    id: "user-1" as UserId,
    username: " Ada ",
    passwordHash: "$argon2id$hash",
    now: "2026-06-13T00:00:00.000Z"
  });

  expect(findUserByUsername(state, "Ada")?.id).toBe("user-1");
}
);

/** Adds a user with a deterministic password hash for domain test setup. */
function addUser(state: TodoState, id: UserId, username: string, now: string): TodoState {
  return createUser(state, {
    id,
    username,
    passwordHash: `$argon2id$${username}`,
    now
  });
}

/** Creates a state with one owner and one owned list. */
function createListWithOwner(ownerId: UserId, listId: TodoListId, now: string): TodoState {
  return createTodoList(addUser(createInitialTodoState(), ownerId, "ada", now), {
    id: listId,
    title: "Workshop prep",
    createdBy: ownerId,
    now
  });
}

/** Creates a state with one owner, one member, and one shared list. */
function createListWithUsers(input: {
  readonly listId: TodoListId;
  readonly ownerId: UserId;
  readonly memberId: UserId;
  readonly now: string;
}): TodoState {
  const withOwnerList = createListWithOwner(input.ownerId, input.listId, input.now);
  const withMemberUser = addUser(withOwnerList, input.memberId, "grace", input.now);

  return addListMember(withMemberUser, {
    listId: input.listId,
    actorId: input.ownerId,
    userId: input.memberId,
    now: input.now
  });
}

/** Raises a focused failure when a required test object is missing. */
function fail(message: string): never {
  throw new Error(message);
}

/** Asserts a domain operation fails with one stable domain error code. */
function expectDomainError(operation: () => unknown, code: string): void {
  expect(operation).toThrow(DomainError);

  try {
    operation();
  } catch (error) {
    expect(error).toBeInstanceOf(DomainError);
    expect((error as DomainError).code).toBe(code);
    return;
  }

  throw new Error(`Expected DomainError ${code}.`);
}
