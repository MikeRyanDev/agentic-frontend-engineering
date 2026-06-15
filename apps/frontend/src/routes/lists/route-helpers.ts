import type { AppContextValue } from "../../app/AppProvider.js";
import type { TodoListId, TodoListView } from "../../api/types.js";

/** Chooses the post-auth route from viewport, remembered list, and visible list state. */
export function chooseAuthenticatedDestination(app: AppContextValue): string {
  if (app.lists.length === 0 && app.listsLoad.status === "ready") {
    return "/lists/new";
  }

  if (app.isMobile) {
    return "/lists";
  }

  const selectedListId = readValidStoredListId(app.selectedListStorage.read(), app.lists);
  const fallbackListId = app.lists[0]?.id;
  const listId = selectedListId ?? fallbackListId;

  return listId === undefined ? "/lists" : `/lists/${encodeURIComponent(listId)}`;
}

/** Returns a stored list ID only when it is still visible. */
export function readValidStoredListId(
  selectedListId: TodoListId | undefined,
  lists: readonly Pick<TodoListView, "id">[]
): TodoListId | undefined {
  if (selectedListId === undefined) {
    return undefined;
  }

  return lists.some((list) => list.id === selectedListId) ? selectedListId : undefined;
}
