import {
  addListMember,
  addTodoItem,
  assignTodoItem,
  completeTodoItem,
  createInitialTodoState,
  createTodoList,
  createUser,
  DomainError,
  findUserByUsername,
  getTodoList,
  getTodoListForUser,
  getUser,
  listMemberIds,
  listTodoListsForUser,
  listTodoLists,
  removeListMember,
  type AddTodoInput,
  type AssignTodoToCollaboratorInput,
  type CompleteTodoInput,
  type CreateTodoListInput,
  type CreateUserInput,
  type ListMembership,
  type TodoState,
  type TodoItem,
  type TodoList,
  type User,
  type UserId
} from "@afe/domain";

import { ApiError } from "./errors.js";

export interface SafeUser {
  readonly id: UserId;
  readonly username: string;
}

export interface ListMemberView {
  readonly userId: UserId;
  readonly user: SafeUser;
  readonly role: ListMembership["role"];
  readonly createdAt: string;
}

export interface TodoItemView {
  readonly id: TodoItem["id"];
  readonly title: string;
  readonly createdBy: UserId;
  readonly createdByUser: SafeUser;
  readonly createdAt: string;
  readonly assignedTo?: UserId;
  readonly assignedToUser?: SafeUser;
  readonly assignedBy?: UserId;
  readonly assignedByUser?: SafeUser;
  readonly assignedAt?: string;
  readonly completedAt?: string;
  readonly completedBy?: UserId;
  readonly completedByUser?: SafeUser;
}

export interface TodoListView {
  readonly id: TodoList["id"];
  readonly title: string;
  readonly createdBy: UserId;
  readonly createdByUser: SafeUser;
  readonly createdAt: string;
  readonly members: readonly ListMemberView[];
  readonly todos: readonly TodoItemView[];
}

export interface TodoSnapshot {
  readonly lists: readonly TodoListView[];
}

/** Provides the API with an in-memory side-effect boundary around pure domain transitions. */
export class InMemoryTodoRepository {
  private state: TodoState = createInitialTodoState();

  /** Returns a read-only snapshot of the current TODO read model. */
  public getSnapshot(): TodoSnapshot {
    return {
      lists: listTodoLists(this.state).map(
        /** Converts persisted lists into safe API read models. */
        (list) => this.toTodoListView(list)
      )
    };
  }

  /** Creates a user and persists the resulting TODO state. */
  public createUser(input: CreateUserInput): User {
    this.state = createUser(this.state, input);
    return this.getUser(input.id);
  }

  /** Returns one user by id. */
  public getUser(userId: UserId): User {
    return getUser(this.state, userId);
  }

  /** Returns one safe user by id. */
  public getSafeUser(userId: UserId): SafeUser {
    return this.toSafeUserById(userId);
  }

  /** Returns one user by username when it exists. */
  public findUserByUsername(username: string): User | undefined {
    return findUserByUsername(this.state, username);
  }

  /** Creates a TODO list and persists the resulting TODO state. */
  public createList(input: CreateTodoListInput): TodoList {
    this.state = createTodoList(this.state, input);
    return getTodoList(this.state, input.id);
  }

  /** Returns TODO lists visible to the authenticated user. */
  public listListViewsForUser(userId: UserId): readonly TodoListView[] {
    return listTodoListsForUser(this.state, userId).map(
      /** Converts visible lists into safe API read models. */
      (list) => this.toTodoListView(list)
    );
  }

  /** Returns one TODO list visible to the authenticated user. */
  public getListViewForUser(listId: TodoList["id"], userId: UserId): TodoListView {
    return this.toTodoListView(this.getVisibleList(listId, userId));
  }

  /** Returns members for a visible TODO list. */
  public listMemberViewsForUser(listId: TodoList["id"], userId: UserId): readonly ListMemberView[] {
    return this.toListMemberViews(this.getVisibleList(listId, userId));
  }

  /** Adds one username-identified member when the actor owns the visible list. */
  public addListMemberByUsername(input: {
    readonly listId: TodoList["id"];
    readonly actorId: UserId;
    readonly username: string;
    readonly now: string;
  }): ListMemberView {
    this.getVisibleList(input.listId, input.actorId);

    const user = this.findUserByUsername(input.username);

    if (user === undefined) {
      throw new ApiError(404, "USER_NOT_FOUND", "User was not found.");
    }

    this.state = addListMember(this.state, {
      listId: input.listId,
      actorId: input.actorId,
      userId: user.id,
      now: input.now
    });

    return this.getMemberView(input.listId, user.id);
  }

  /** Removes one member when the actor owns the visible list. */
  public removeListMember(input: {
    readonly listId: TodoList["id"];
    readonly actorId: UserId;
    readonly userId: UserId;
  }): ListMemberView {
    const list = this.getVisibleList(input.listId, input.actorId);
    const member = this.toListMemberView(this.getMembershipOrThrow(list, input.userId));

    this.state = removeListMember(this.state, input);

    return member;
  }

  /** Returns all current member user ids for a visible list. */
  public listMemberUserIdsForUser(listId: TodoList["id"], userId: UserId): readonly UserId[] {
    return listMemberIds(this.getVisibleList(listId, userId));
  }

  /** Returns all current member user ids for an existing list. */
  public listMemberUserIds(listId: TodoList["id"]): readonly UserId[] {
    return listMemberIds(getTodoList(this.state, listId));
  }

  /** Creates a TODO item for a list visible to the authenticated user. */
  public addTodo(input: AddTodoInput): TodoItem {
    this.getVisibleList(input.listId, input.createdBy);
    this.state = addTodoItem(this.state, input);
    return this.getTodo(input.listId, input.id);
  }

  /** Assigns a TODO to a current collaborator while preserving the actor. */
  public assignTodo(input: AssignTodoToCollaboratorInput): TodoItem {
    this.getVisibleList(input.listId, input.actorId);
    this.state = assignTodoItem(this.state, input);
    return this.getTodo(input.listId, input.todoId);
  }

  /** Completes a TODO for a member and returns the existing item when already complete. */
  public completeTodo(input: CompleteTodoInput): TodoItem {
    this.getVisibleList(input.listId, input.completedBy);

    try {
      this.state = completeTodoItem(this.state, input);
    } catch (error) {
      if (error instanceof DomainError && error.code === "TODO_ALREADY_COMPLETE") {
        return this.getTodo(input.listId, input.todoId);
      }

      throw error;
    }

    return this.getTodo(input.listId, input.todoId);
  }

  /** Returns one TODO list without owner filtering for internal use. */
  public getList(listId: TodoList["id"]): TodoList {
    return getTodoList(this.state, listId);
  }

  /** Converts a persisted TODO list into the safe API read model. */
  public toTodoListView(list: TodoList): TodoListView {
    return {
      id: list.id,
      title: list.title,
      createdBy: list.createdBy,
      createdByUser: this.toSafeUserById(list.createdBy),
      createdAt: list.createdAt,
      members: this.toListMemberViews(list),
      todos: list.todos.map(
        /** Converts persisted TODO items into safe API read models. */
        (todo) => this.toTodoItemView(todo)
      )
    };
  }

  /** Converts a persisted TODO item into the safe API read model. */
  public toTodoItemView(todo: TodoItem): TodoItemView {
    return {
      id: todo.id,
      title: todo.title,
      createdBy: todo.createdBy,
      createdByUser: this.toSafeUserById(todo.createdBy),
      createdAt: todo.createdAt,
      ...(todo.assignedTo === undefined
        ? {}
        : {
            assignedTo: todo.assignedTo,
            assignedToUser: this.toSafeUserById(todo.assignedTo)
          }),
      ...(todo.assignedBy === undefined
        ? {}
        : {
            assignedBy: todo.assignedBy,
            assignedByUser: this.toSafeUserById(todo.assignedBy)
          }),
      ...(todo.assignedAt === undefined
        ? {}
        : {
            assignedAt: todo.assignedAt
          }),
      ...(todo.completedAt === undefined
        ? {}
        : {
            completedAt: todo.completedAt
          }),
      ...(todo.completedBy === undefined
        ? {}
        : {
            completedBy: todo.completedBy,
            completedByUser: this.toSafeUserById(todo.completedBy)
          })
    };
  }

  /** Returns one TODO item or raises when it is missing. */
  private getTodo(listId: TodoList["id"], todoId: TodoItem["id"]): TodoItem {
    const todo = getTodoList(this.state, listId).todos.find(
      /** Finds the requested TODO in a freshly updated list. */
      (item: TodoItem) => item.id === todoId
    );

    if (todo === undefined) {
      throw new Error(`TODO ${todoId} was not found after domain mutation.`);
    }

    return todo;
  }

  /** Returns a visible list, hiding unauthorized list existence from non-members. */
  private getVisibleList(listId: TodoList["id"], userId: UserId): TodoList {
    try {
      return getTodoListForUser(this.state, listId, userId);
    } catch (error) {
      if (error instanceof DomainError && error.code === "FORBIDDEN") {
        throw new ApiError(404, "LIST_NOT_FOUND", `List ${listId} was not found.`);
      }

      throw error;
    }
  }

  /** Returns one member view from the latest list state. */
  private getMemberView(listId: TodoList["id"], userId: UserId): ListMemberView {
    return this.toListMemberView(this.getMembershipOrThrow(getTodoList(this.state, listId), userId));
  }

  /** Returns a membership or raises a stable not-found API error. */
  private getMembershipOrThrow(list: TodoList, userId: UserId): ListMembership {
    getUser(this.state, userId);

    const membership = list.memberships.find(
      /** Matches the requested member by user id. */
      (candidate) => candidate.userId === userId
    );

    if (membership === undefined) {
      throw new ApiError(404, "MEMBER_NOT_FOUND", "List member was not found.");
    }

    return membership;
  }

  /** Converts all persisted memberships into safe API member views. */
  private toListMemberViews(list: TodoList): readonly ListMemberView[] {
    return list.memberships.map(
      /** Converts one persisted membership into a safe API member view. */
      (membership) => this.toListMemberView(membership)
    );
  }

  /** Converts one persisted membership into the safe API member shape. */
  private toListMemberView(membership: ListMembership): ListMemberView {
    return {
      userId: membership.userId,
      user: this.toSafeUserById(membership.userId),
      role: membership.role,
      createdAt: membership.createdAt
    };
  }

  /** Converts an internal user record into the safe API user shape. */
  private toSafeUserById(userId: UserId): SafeUser {
    const user = getUser(this.state, userId);

    return {
      id: user.id,
      username: user.username
    };
  }
}
