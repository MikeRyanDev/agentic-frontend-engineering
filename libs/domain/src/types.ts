export type Brand<Value, Name extends string> = Value & { readonly __brand: Name };

export type UserId = Brand<string, "UserId">;

export type TodoListId = Brand<string, "TodoListId">;

export type TodoId = Brand<string, "TodoId">;

export type ListRole = "owner" | "member";

export interface User {
  readonly id: UserId;
  readonly username: string;
  readonly passwordHash: string;
  readonly createdAt: string;
}

export interface ListMembership {
  readonly listId: TodoListId;
  readonly userId: UserId;
  readonly role: ListRole;
  readonly createdAt: string;
}

export interface TodoItem {
  readonly id: TodoId;
  readonly title: string;
  readonly createdBy: UserId;
  readonly createdAt: string;
  readonly assignedTo?: UserId;
  readonly assignedBy?: UserId;
  readonly assignedAt?: string;
  readonly completedAt?: string;
  readonly completedBy?: UserId;
}

export interface TodoList {
  readonly id: TodoListId;
  readonly title: string;
  readonly createdBy: UserId;
  readonly createdAt: string;
  readonly memberships: readonly ListMembership[];
  readonly todos: readonly TodoItem[];
}

export interface TodoState {
  readonly users: Readonly<Record<UserId, User>>;
  readonly lists: Readonly<Record<TodoListId, TodoList>>;
}

export interface CreateUserInput {
  readonly id: UserId;
  readonly username: string;
  readonly passwordHash: string;
  readonly now: string;
}

export interface CreateTodoListInput {
  readonly id: TodoListId;
  readonly title: string;
  readonly createdBy: UserId;
  readonly now: string;
}

export interface AddTodoInput {
  readonly id: TodoId;
  readonly listId: TodoListId;
  readonly title: string;
  readonly createdBy: UserId;
  readonly now: string;
}

export interface AssignTodoToCollaboratorInput {
  readonly listId: TodoListId;
  readonly todoId: TodoId;
  readonly actorId: UserId;
  readonly assigneeId: UserId;
  readonly now: string;
}

export interface AssignTodoInput {
  readonly listId: TodoListId;
  readonly todoId: TodoId;
  readonly userId: UserId;
  readonly actorId?: UserId;
  readonly assigneeId?: UserId;
  readonly now?: string;
}

export interface CompleteTodoInput {
  readonly listId: TodoListId;
  readonly todoId: TodoId;
  readonly completedBy: UserId;
  readonly now: string;
}

export interface AddListMemberInput {
  readonly listId: TodoListId;
  readonly actorId: UserId;
  readonly userId: UserId;
  readonly now: string;
}

export interface RemoveListMemberInput {
  readonly listId: TodoListId;
  readonly actorId: UserId;
  readonly userId: UserId;
}
