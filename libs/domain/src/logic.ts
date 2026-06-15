import type {
  AddListMemberInput,
  AddTodoInput,
  AssignTodoInput,
  AssignTodoToCollaboratorInput,
  CompleteTodoInput,
  CreateTodoListInput,
  CreateUserInput,
  ListMembership,
  RemoveListMemberInput,
  TodoState,
  TodoItem,
  TodoList,
  User
} from "./types.js";

export class DomainError extends Error {
  /** Creates a business-rule error with a stable machine-readable code. */
  public constructor(
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = "DomainError";
  }
}

/** Creates an empty TODO application state. */
export function createInitialTodoState(): TodoState {
  return {
    users: {},
    lists: {}
  };
}

/** Adds a password-authenticated user after validating username uniqueness. */
export function createUser(state: TodoState, input: CreateUserInput): TodoState {
  const username = normalizeRequiredText(input.username, "username");
  const passwordHash = normalizeRequiredText(input.passwordHash, "passwordHash");

  if (state.users[input.id] !== undefined) {
    throw new DomainError("USER_EXISTS", `User ${input.id} already exists.`);
  }

  if (findUserByUsername(state, username) !== undefined) {
    throw new DomainError("USERNAME_EXISTS", "Username is already registered.");
  }

  const user: User = {
    id: input.id,
    username,
    passwordHash,
    createdAt: input.now
  };

  return {
    ...state,
    users: {
      ...state.users,
      [input.id]: user
    }
  };
}

/** Creates a TODO list owned by an existing user. */
export function createTodoList(state: TodoState, input: CreateTodoListInput): TodoState {
  const title = normalizeRequiredText(input.title, "title");
  assertUserExists(state, input.createdBy);

  if (state.lists[input.id] !== undefined) {
    throw new DomainError("LIST_EXISTS", `List ${input.id} already exists.`);
  }

  const list: TodoList = {
    id: input.id,
    title,
    createdBy: input.createdBy,
    createdAt: input.now,
    memberships: [
      {
        listId: input.id,
        userId: input.createdBy,
        role: "owner",
        createdAt: input.now
      }
    ],
    todos: []
  };

  return {
    ...state,
    lists: {
      ...state.lists,
      [input.id]: list
    }
  };
}

/** Adds an incomplete TODO item to an existing list. */
export function addTodoItem(state: TodoState, input: AddTodoInput): TodoState {
  const title = normalizeRequiredText(input.title, "title");
  const list = getListOrThrow(state, input.listId);
  assertUserExists(state, input.createdBy);
  assertCanMutateTodos(list, input.createdBy);

  if (
    list.todos.some(
      /** Checks whether the requested TODO id is already present. */
      (todo) => todo.id === input.id
    )
  ) {
    throw new DomainError("TODO_EXISTS", `TODO ${input.id} already exists in list ${input.listId}.`);
  }

  const todo: TodoItem = {
    id: input.id,
    title,
    createdBy: input.createdBy,
    createdAt: input.now
  };

  return replaceList(state, {
    ...list,
    todos: [...list.todos, todo]
  });
}

/** Assigns a TODO to a collaborator when the item is still open. */
export function assignTodoItem(state: TodoState, input: AssignTodoInput | AssignTodoToCollaboratorInput): TodoState {
  const list = getListOrThrow(state, input.listId);
  const actorId = getAssignmentActorId(input);
  const assigneeId = getAssignmentAssigneeId(input);
  const assignedAt = getAssignmentTimestamp(input);

  assertUserExists(state, actorId);
  assertUserExists(state, assigneeId);
  assertCanMutateTodos(list, actorId);

  if (!canMutateTodos(list, assigneeId)) {
    throw new DomainError("ASSIGNEE_NOT_MEMBER", `User ${assigneeId} is not a member of list ${input.listId}.`);
  }

  const updatedTodos = list.todos.map(
    /** Assigns the matching TODO while preserving every other item. */
    (todo) => {
      if (todo.id !== input.todoId) {
        return todo;
      }

      if (todo.completedAt !== undefined) {
        throw new DomainError("TODO_ALREADY_COMPLETE", `TODO ${input.todoId} is already complete.`);
      }

      return {
        ...todo,
        assignedTo: assigneeId,
        assignedBy: actorId,
        ...(assignedAt === undefined ? {} : { assignedAt })
      };
    }
  );

  assertTodoWasFound(list, input.todoId);

  return replaceList(state, {
    ...list,
    todos: updatedTodos
  });
}

/** Assigns a TODO to the acting user for callers that have not adopted assignee input yet. */
export function assignTodoToSelf(state: TodoState, input: AssignTodoInput): TodoState {
  return assignTodoItem(state, input);
}

/** Marks an open TODO complete by an existing user. */
export function completeTodoItem(state: TodoState, input: CompleteTodoInput): TodoState {
  const list = getListOrThrow(state, input.listId);
  assertUserExists(state, input.completedBy);
  assertCanMutateTodos(list, input.completedBy);

  const updatedTodos = list.todos.map(
    /** Completes the matching TODO while preserving every other item. */
    (todo) => {
      if (todo.id !== input.todoId) {
        return todo;
      }

      if (todo.completedAt !== undefined) {
        throw new DomainError("TODO_ALREADY_COMPLETE", `TODO ${input.todoId} is already complete.`);
      }

      return {
        ...todo,
        completedAt: input.now,
        completedBy: input.completedBy
      };
    }
  );

  assertTodoWasFound(list, input.todoId);

  return replaceList(state, {
    ...list,
    todos: updatedTodos
  });
}

/** Adds a direct member to a TODO list when the actor owns it. */
export function addListMember(state: TodoState, input: AddListMemberInput): TodoState {
  const list = getListOrThrow(state, input.listId);
  assertUserExists(state, input.actorId);
  assertUserExists(state, input.userId);
  assertCanManageMembers(list, input.actorId);

  if (getMembership(list, input.userId) !== undefined) {
    throw new DomainError("MEMBER_ALREADY_EXISTS", `User ${input.userId} is already a member of list ${input.listId}.`);
  }

  const membership: ListMembership = {
    listId: input.listId,
    userId: input.userId,
    role: "member",
    createdAt: input.now
  };

  return replaceList(state, {
    ...list,
    memberships: [...list.memberships, membership]
  });
}

/** Removes a direct member from a TODO list when the actor owns it. */
export function removeListMember(state: TodoState, input: RemoveListMemberInput): TodoState {
  const list = getListOrThrow(state, input.listId);
  assertUserExists(state, input.actorId);
  assertUserExists(state, input.userId);
  assertCanManageMembers(list, input.actorId);

  const membership = getMembership(list, input.userId);

  if (membership === undefined) {
    return state;
  }

  if (membership.role === "owner" || input.userId === list.createdBy) {
    throw new DomainError("OWNER_CANNOT_BE_REMOVED", "The list owner cannot be removed.");
  }

  return replaceList(state, {
    ...list,
    memberships: list.memberships.filter(
      /** Keeps every membership except the requested member. */
      (candidate) => candidate.userId !== input.userId
    )
  });
}

/** Returns all TODO lists in creation order for read-model consumers. */
export function listTodoLists(state: TodoState): readonly TodoList[] {
  return Object.values(state.lists).sort(
    /** Sorts lists by creation timestamp for stable read models. */
    (a, b) => a.createdAt.localeCompare(b.createdAt)
  );
}

/** Returns all TODO lists visible to one user in creation order. */
export function listTodoListsForUser(state: TodoState, userId: User["id"]): readonly TodoList[] {
  assertUserExists(state, userId);

  return listTodoLists(state).filter(
    /** Keeps only lists visible to the requested authenticated user. */
    (list) => canReadList(list, userId)
  );
}

/** Returns one TODO list or throws a domain error for missing data. */
export function getTodoList(state: TodoState, id: TodoList["id"]): TodoList {
  return getListOrThrow(state, id);
}

/** Returns one TODO list only when it is visible to the requested user. */
export function getTodoListForUser(state: TodoState, id: TodoList["id"], userId: User["id"]): TodoList {
  const list = getListOrThrow(state, id);
  assertUserExists(state, userId);

  assertCanReadList(list, userId);

  return list;
}

/** Returns member ids for a list in membership insertion order. */
export function listMemberIds(list: TodoList): readonly User["id"][] {
  return list.memberships.map(
    /** Projects each membership to its user id. */
    (membership) => membership.userId
  );
}

/** Checks whether a user can read a list. */
export function canReadList(list: TodoList, userId: User["id"]): boolean {
  return getMembership(list, userId) !== undefined;
}

/** Checks whether a user can mutate TODOs in a list. */
export function canMutateTodos(list: TodoList, userId: User["id"]): boolean {
  return canReadList(list, userId);
}

/** Checks whether a user can manage members in a list. */
export function canManageMembers(list: TodoList, userId: User["id"]): boolean {
  return getMembership(list, userId)?.role === "owner";
}

/** Returns one user by id or raises a typed domain error. */
export function getUser(state: TodoState, userId: User["id"]): User {
  return getUserOrThrow(state, userId);
}

/** Returns one user by username when one exists. */
export function findUserByUsername(state: TodoState, username: string): User | undefined {
  const normalized = normalizeRequiredText(username, "username");

  return Object.values(state.users).find(
    /** Matches usernames exactly after domain normalization. */
    (user) => user.username === normalized
  );
}

/** Normalizes required text fields before they enter TODO state. */
function normalizeRequiredText(value: string, fieldName: string): string {
  const normalized = value.trim();

  if (normalized.length === 0) {
    throw new DomainError("REQUIRED_TEXT", `${fieldName} is required.`);
  }

  return normalized;
}

/** Returns the acting user id from current or legacy assignment input. */
function getAssignmentActorId(input: AssignTodoInput | AssignTodoToCollaboratorInput): User["id"] {
  if ("actorId" in input && input.actorId !== undefined) {
    return input.actorId;
  }

  if (isLegacyAssignmentInput(input)) {
    return input.userId;
  }

  return input.actorId;
}

/** Returns the assignee user id from current or legacy assignment input. */
function getAssignmentAssigneeId(input: AssignTodoInput | AssignTodoToCollaboratorInput): User["id"] {
  if ("assigneeId" in input && input.assigneeId !== undefined) {
    return input.assigneeId;
  }

  if (isLegacyAssignmentInput(input)) {
    return input.userId;
  }

  return input.assigneeId;
}

/** Returns the assignment timestamp when the caller supplied one. */
function getAssignmentTimestamp(input: AssignTodoInput | AssignTodoToCollaboratorInput): string | undefined {
  if ("now" in input) {
    return input.now;
  }

  return undefined;
}

/** Checks whether assignment input is the legacy self-assignment shape. */
function isLegacyAssignmentInput(input: AssignTodoInput | AssignTodoToCollaboratorInput): input is AssignTodoInput {
  return "userId" in input;
}

/** Checks that a user id exists in TODO state. */
function assertUserExists(state: TodoState, userId: User["id"]): void {
  if (state.users[userId] === undefined) {
    throw new DomainError("USER_NOT_FOUND", `User ${userId} was not found.`);
  }
}

/** Checks that a user can read a list. */
function assertCanReadList(list: TodoList, userId: User["id"]): void {
  if (!canReadList(list, userId)) {
    throw new DomainError("FORBIDDEN", `User ${userId} cannot read list ${list.id}.`);
  }
}

/** Checks that a user can mutate TODOs in a list. */
function assertCanMutateTodos(list: TodoList, userId: User["id"]): void {
  if (!canMutateTodos(list, userId)) {
    throw new DomainError("FORBIDDEN", `User ${userId} cannot mutate TODOs in list ${list.id}.`);
  }
}

/** Checks that a user can manage members in a list. */
function assertCanManageMembers(list: TodoList, userId: User["id"]): void {
  if (!canManageMembers(list, userId)) {
    throw new DomainError("FORBIDDEN", `User ${userId} cannot manage members in list ${list.id}.`);
  }
}

/** Returns a user's list membership when one exists. */
function getMembership(list: TodoList, userId: User["id"]): ListMembership | undefined {
  return list.memberships.find(
    /** Matches memberships by user id. */
    (membership) => membership.userId === userId
  );
}

/** Returns a user or raises a typed domain error. */
function getUserOrThrow(state: TodoState, userId: User["id"]): User {
  const user = state.users[userId];

  if (user === undefined) {
    throw new DomainError("USER_NOT_FOUND", `User ${userId} was not found.`);
  }

  return user;
}

/** Returns a list or raises a typed domain error. */
function getListOrThrow(state: TodoState, listId: TodoList["id"]): TodoList {
  const list = state.lists[listId];

  if (list === undefined) {
    throw new DomainError("LIST_NOT_FOUND", `List ${listId} was not found.`);
  }

  return list;
}

/** Replaces one list in immutable TODO state. */
function replaceList(state: TodoState, list: TodoList): TodoState {
  return {
    ...state,
    lists: {
      ...state.lists,
      [list.id]: list
    }
  };
}

/** Raises a typed error when a requested TODO id is missing from a list. */
function assertTodoWasFound(list: TodoList, todoId: TodoItem["id"]): void {
  if (
    !list.todos.some(
      /** Checks whether a list contains the requested TODO id. */
      (todo) => todo.id === todoId
    )
  ) {
    throw new DomainError("TODO_NOT_FOUND", `TODO ${todoId} was not found in list ${list.id}.`);
  }
}
