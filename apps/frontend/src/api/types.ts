export type UserId = string;

export type TodoListId = string;

export type TodoId = string;

export type ListRole = "owner" | "member";

export interface SafeUser {
  readonly id: UserId;
  readonly username: string;
}

export interface AuthUser {
  readonly id: UserId;
  readonly username: string;
}

export interface AuthSessionResponse {
  readonly user: AuthUser;
}

export interface AuthCredentials {
  readonly username: string;
  readonly password: string;
}

export interface ListMemberView {
  readonly userId: UserId;
  readonly user: SafeUser;
  readonly role: ListRole;
  readonly createdAt: string;
}

export interface TodoItemView {
  readonly id: TodoId;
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
  readonly id: TodoListId;
  readonly title: string;
  readonly createdBy: UserId;
  readonly createdByUser: SafeUser;
  readonly createdAt: string;
  readonly members: readonly ListMemberView[];
  readonly todos: readonly TodoItemView[];
}

export interface ApiErrorBody {
  readonly error: string;
  readonly message: string;
  readonly issues?: unknown;
}

export interface TodoListsSnapshotMessage {
  readonly type: "todo-lists.snapshot";
  readonly lists: readonly TodoListView[];
}

export interface TodoListSnapshotMessage {
  readonly type: "todo-list.snapshot";
  readonly list: TodoListView;
}

export interface TodoEventMetadata {
  readonly eventId: string;
  readonly occurredAt: string;
  readonly actor?: SafeUser;
}

export type TodoRealtimeEvent =
  | (TodoEventMetadata & {
      readonly type: "todo-list.created";
      readonly listId: TodoListId;
      readonly list: TodoListView;
    })
  | (TodoEventMetadata & {
      readonly type: "todo.created";
      readonly listId: TodoListId;
      readonly todo: TodoItemView;
    })
  | (TodoEventMetadata & {
      readonly type: "todo.assigned";
      readonly listId: TodoListId;
      readonly todo: TodoItemView;
    })
  | (TodoEventMetadata & {
      readonly type: "todo.completed";
      readonly listId: TodoListId;
      readonly todo: TodoItemView;
    })
  | (TodoEventMetadata & {
      readonly type: "list.member.added";
      readonly listId: TodoListId;
      readonly member: ListMemberView;
    })
  | (TodoEventMetadata & {
      readonly type: "list.member.removed";
      readonly listId: TodoListId;
      readonly member: ListMemberView;
    });

export type TodoRealtimeMessage = TodoListsSnapshotMessage | TodoListSnapshotMessage | TodoRealtimeEvent;

export type ConnectionState =
  | {
      readonly status: "idle";
    }
  | {
      readonly status: "connecting";
    }
  | {
      readonly status: "open";
    }
  | {
      readonly reason?: string;
      readonly status: "closed";
    }
  | {
      readonly reason?: string;
      readonly status: "reconnecting";
    }
  | {
      readonly reason: string;
      readonly status: "failed";
    };
