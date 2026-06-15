import type { ListMemberView, TodoItemView, TodoListId, TodoListView, UserId } from "../api/types";

export interface ListCounts {
  readonly completedItems: number;
  readonly memberCount: number;
  readonly openItems: number;
  readonly totalItems: number;
}

export interface GroupedItems {
  readonly completed: readonly TodoItemView[];
  readonly open: readonly TodoItemView[];
}

export interface AssignmentOption {
  readonly label: string;
  readonly user: ListMemberView["user"];
  readonly userId: UserId;
}

/** Derives item and member counts from one canonical list view. */
export function getListCounts(list: TodoListView): ListCounts {
  const completedItems = list.todos.filter(isCompletedTodo).length;

  return {
    completedItems,
    memberCount: list.members.length,
    openItems: list.todos.length - completedItems,
    totalItems: list.todos.length
  };
}

/** Checks whether one user is the owner of a list. */
export function isListOwner(list: TodoListView, userId: UserId): boolean {
  return list.members.some((member) => member.userId === userId && member.role === "owner");
}

/** Checks whether one user is a current member of a list. */
export function isCurrentListMember(list: TodoListView, userId: UserId): boolean {
  return list.members.some((member) => member.userId === userId);
}

/** Returns a selected list ID only when it exists in the visible lists. */
export function validateSelectedListId(
  selectedListId: TodoListId | undefined,
  visibleLists: readonly Pick<TodoListView, "id">[]
): TodoListId | undefined {
  if (selectedListId === undefined) {
    return undefined;
  }

  return visibleLists.some((list) => list.id === selectedListId) ? selectedListId : undefined;
}

/** Groups list items into open items first and completed items below. */
export function getGroupedItems(list: TodoListView): GroupedItems {
  return {
    completed: sortTodosOldestFirst(list.todos.filter(isCompletedTodo)),
    open: sortTodosOldestFirst(list.todos.filter((todo) => !isCompletedTodo(todo)))
  };
}

/** Returns a display label for an item's current assignee. */
export function getAssigneeLabel(todo: TodoItemView, currentUserId?: UserId): string {
  if (todo.assignedTo === undefined) {
    return "Unassigned";
  }

  if (todo.assignedTo === currentUserId) {
    return "You";
  }

  return todo.assignedToUser?.username ?? "Former member";
}

/** Returns a display label for the user who completed an item. */
export function getCompleterLabel(todo: TodoItemView, currentUserId?: UserId): string | undefined {
  if (todo.completedBy === undefined) {
    return undefined;
  }

  if (todo.completedBy === currentUserId) {
    return "You";
  }

  return todo.completedByUser?.username ?? "Former member";
}

/** Returns member assignment options ordered for the current user workflow. */
export function getAssignmentOptions(
  list: TodoListView,
  currentUserId: UserId,
  todo: TodoItemView
): readonly AssignmentOption[] {
  const sortedMembers = [...list.members].sort(compareMembersByUsername);
  const currentMember = sortedMembers.find((member) => member.userId === currentUserId);
  const shouldPromoteCurrentUser = currentMember !== undefined && todo.assignedTo !== currentUserId;
  const otherMembers = sortedMembers.filter((member) => !shouldPromoteCurrentUser || member.userId !== currentUserId);
  const options = otherMembers.map(toAssignmentOption);

  if (!shouldPromoteCurrentUser) {
    return options;
  }

  return [
    {
      label: "Assign to me",
      user: currentMember.user,
      userId: currentMember.userId
    },
    ...options
  ];
}

/** Checks whether an item has been completed. */
function isCompletedTodo(todo: TodoItemView): boolean {
  return todo.completedAt !== undefined;
}

/** Sorts todo items by creation time from oldest to newest. */
function sortTodosOldestFirst(todos: readonly TodoItemView[]): readonly TodoItemView[] {
  return [...todos].sort(compareTodosByCreatedAt);
}

/** Compares two todo items by creation timestamp. */
function compareTodosByCreatedAt(left: TodoItemView, right: TodoItemView): number {
  return left.createdAt.localeCompare(right.createdAt);
}

/** Compares two list members by username. */
function compareMembersByUsername(left: ListMemberView, right: ListMemberView): number {
  return left.user.username.localeCompare(right.user.username);
}

/** Converts one member view into a picker option. */
function toAssignmentOption(member: ListMemberView): AssignmentOption {
  return {
    label: member.user.username,
    user: member.user,
    userId: member.userId
  };
}
