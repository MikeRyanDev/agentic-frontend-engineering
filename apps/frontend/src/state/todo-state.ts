import type {
  ListMemberView,
  TodoItemView,
  TodoListId,
  TodoListView,
  TodoRealtimeEvent,
  TodoRealtimeMessage,
  UserId
} from "../api/types";

export interface LostAccessSignal {
  readonly listId: TodoListId;
  readonly listTitle?: string;
  readonly removedUserId: UserId;
}

export interface TodoListsState {
  readonly highlightedListIds: readonly TodoListId[];
  readonly lists: readonly TodoListView[];
  readonly lostAccess?: LostAccessSignal;
  readonly needsRefetch: boolean;
}

export interface ApplyTodoRealtimeOptions {
  readonly currentUserId: UserId;
  readonly viewedListId?: TodoListId;
}

/** Creates canonical frontend state from visible list snapshots. */
export function createTodoListsState(lists: readonly TodoListView[] = []): TodoListsState {
  return {
    highlightedListIds: [],
    lists,
    needsRefetch: false
  };
}

/** Applies one authoritative snapshot or incremental realtime message to state. */
export function applyTodoRealtimeMessage(
  state: TodoListsState,
  message: TodoRealtimeMessage,
  options: ApplyTodoRealtimeOptions
): TodoListsState {
  if (message.type === "todo-lists.snapshot") {
    const lostAccess = state.lostAccess ?? getLostAccessFromSnapshot(state, message.lists, options);
    const lists =
      lostAccess === undefined ? message.lists : message.lists.filter((list) => list.id !== lostAccess.listId);

    return {
      highlightedListIds: [],
      lists,
      ...(lostAccess === undefined ? {} : { lostAccess }),
      needsRefetch: false
    };
  }

  if (message.type === "todo-list.snapshot") {
    if (state.lostAccess?.listId === message.list.id) {
      return {
        ...state,
        highlightedListIds: removeListId(state.highlightedListIds, message.list.id),
        needsRefetch: false
      };
    }

    return {
      ...state,
      highlightedListIds: removeListId(state.highlightedListIds, message.list.id),
      lists: upsertList(state.lists, message.list),
      needsRefetch: false
    };
  }

  return applyTodoRealtimeEvent(state, message, options);
}

/** Detects when an authoritative all-lists snapshot no longer contains the active list. */
function getLostAccessFromSnapshot(
  state: TodoListsState,
  nextLists: readonly TodoListView[],
  options: ApplyTodoRealtimeOptions
): LostAccessSignal | undefined {
  if (options.viewedListId === undefined || nextLists.some((list) => list.id === options.viewedListId)) {
    return undefined;
  }

  const previousList = findList(state.lists, options.viewedListId);

  if (previousList === undefined) {
    return undefined;
  }

  return {
    listId: previousList.id,
    listTitle: previousList.title,
    removedUserId: options.currentUserId
  };
}

/** Clears the remote-update highlight for one list. */
export function clearListHighlight(state: TodoListsState, listId: TodoListId): TodoListsState {
  return {
    ...state,
    highlightedListIds: removeListId(state.highlightedListIds, listId)
  };
}

/** Clears the refetch-needed signal after route workers resync. */
export function clearNeedsRefetch(state: TodoListsState): TodoListsState {
  return {
    ...state,
    needsRefetch: false
  };
}

/** Clears the lost-access signal after route workers consume it. */
export function clearLostAccess(state: TodoListsState): TodoListsState {
  return {
    highlightedListIds: state.highlightedListIds,
    lists: state.lists,
    needsRefetch: state.needsRefetch
  };
}

/** Applies one incremental realtime event to the canonical list state. */
function applyTodoRealtimeEvent(
  state: TodoListsState,
  event: TodoRealtimeEvent,
  options: ApplyTodoRealtimeOptions
): TodoListsState {
  if (event.type === "todo-list.created") {
    return {
      ...state,
      highlightedListIds: getNextHighlightedListIds(state, event.listId, options.viewedListId),
      lists: upsertList(state.lists, event.list)
    };
  }

  if (event.type === "todo.created" || event.type === "todo.assigned" || event.type === "todo.completed") {
    return applyTodoItemEvent(state, event, options.viewedListId);
  }

  if (event.type === "list.member.added") {
    return applyMemberAddedEvent(state, event, options.viewedListId);
  }

  return applyMemberRemovedEvent(state, event, options);
}

/** Applies an item event, requesting refetch when the target list is unknown. */
function applyTodoItemEvent(
  state: TodoListsState,
  event: Extract<TodoRealtimeEvent, { readonly todo: TodoItemView }>,
  viewedListId: TodoListId | undefined
): TodoListsState {
  const list = findList(state.lists, event.listId);

  if (list === undefined) {
    return {
      ...state,
      needsRefetch: true
    };
  }

  return {
    ...state,
    highlightedListIds: getNextHighlightedListIds(state, event.listId, viewedListId),
    lists: upsertList(state.lists, {
      ...list,
      todos: upsertTodo(list.todos, event.todo)
    })
  };
}

/** Applies a member-added event, requesting refetch when the target list is unknown. */
function applyMemberAddedEvent(
  state: TodoListsState,
  event: Extract<TodoRealtimeEvent, { readonly type: "list.member.added" }>,
  viewedListId: TodoListId | undefined
): TodoListsState {
  const list = findList(state.lists, event.listId);

  if (list === undefined) {
    return {
      ...state,
      needsRefetch: true
    };
  }

  return {
    ...state,
    highlightedListIds: getNextHighlightedListIds(state, event.listId, viewedListId),
    lists: upsertList(state.lists, {
      ...list,
      members: upsertMember(list.members, event.member)
    })
  };
}

/** Applies a member-removed event and signals lost access for the current user. */
function applyMemberRemovedEvent(
  state: TodoListsState,
  event: Extract<TodoRealtimeEvent, { readonly type: "list.member.removed" }>,
  options: ApplyTodoRealtimeOptions
): TodoListsState {
  const list = findList(state.lists, event.listId);

  if (list === undefined) {
    return state;
  }

  if (event.member.userId === options.currentUserId) {
    return {
      highlightedListIds: removeListId(state.highlightedListIds, event.listId),
      lists: state.lists.filter((candidate) => candidate.id !== event.listId),
      lostAccess: {
        listId: event.listId,
        listTitle: list.title,
        removedUserId: event.member.userId
      },
      needsRefetch: state.needsRefetch
    };
  }

  return {
    ...state,
    highlightedListIds: getNextHighlightedListIds(state, event.listId, options.viewedListId),
    lists: upsertList(state.lists, {
      ...list,
      members: list.members.filter((member) => member.userId !== event.member.userId)
    })
  };
}

/** Returns one list by ID when it is already in local state. */
function findList(lists: readonly TodoListView[], listId: TodoListId): TodoListView | undefined {
  return lists.find((list) => list.id === listId);
}

/** Inserts or replaces a list by domain list ID. */
function upsertList(lists: readonly TodoListView[], list: TodoListView): readonly TodoListView[] {
  if (!lists.some((candidate) => candidate.id === list.id)) {
    return [...lists, list];
  }

  return lists.map((candidate) => (candidate.id === list.id ? list : candidate));
}

/** Inserts or replaces a todo by domain todo ID. */
function upsertTodo(todos: readonly TodoItemView[], todo: TodoItemView): readonly TodoItemView[] {
  if (!todos.some((candidate) => candidate.id === todo.id)) {
    return [...todos, todo];
  }

  return todos.map((candidate) => (candidate.id === todo.id ? todo : candidate));
}

/** Inserts or replaces a member by domain user ID. */
function upsertMember(members: readonly ListMemberView[], member: ListMemberView): readonly ListMemberView[] {
  if (!members.some((candidate) => candidate.userId === member.userId)) {
    return [...members, member];
  }

  return members.map((candidate) => (candidate.userId === member.userId ? member : candidate));
}

/** Returns highlighted list IDs after an offscreen remote update. */
function getNextHighlightedListIds(
  state: TodoListsState,
  listId: TodoListId,
  viewedListId: TodoListId | undefined
): readonly TodoListId[] {
  if (listId === viewedListId || state.highlightedListIds.includes(listId)) {
    return state.highlightedListIds;
  }

  return [...state.highlightedListIds, listId];
}

/** Removes one list ID from an immutable list ID array. */
function removeListId(listIds: readonly TodoListId[], listId: TodoListId): readonly TodoListId[] {
  return listIds.filter((candidate) => candidate !== listId);
}
