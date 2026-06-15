import { randomUUID } from "node:crypto";

import type { TodoId, TodoListId, UserId } from "@afe/domain";

/** Creates a stable user id for persisted records. */
export function createUserId(): UserId {
  return randomUUID() as UserId;
}

/** Creates a stable TODO list id for persisted records. */
export function createTodoListId(): TodoListId {
  return randomUUID() as TodoListId;
}

/** Creates a stable TODO item id for persisted records. */
export function createTodoId(): TodoId {
  return randomUUID() as TodoId;
}
