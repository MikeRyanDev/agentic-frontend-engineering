import type { TodoListId } from "../api/types";

const selectedListStorageKey = "afe.lastSelectedListId";

export interface SelectedListStorage {
  readonly clear: () => void;
  readonly read: () => TodoListId | undefined;
  readonly write: (listId: TodoListId) => void;
}

interface VisibleList {
  readonly id: TodoListId;
}

/** Creates a storage adapter for the locally remembered selected list ID. */
export function createSelectedListStorage(storage: Storage | undefined = getBrowserLocalStorage()): SelectedListStorage {
  return {
    clear: () => removeSelectedListId(storage),
    read: () => readSelectedListId(storage),
    write: (listId) => writeSelectedListId(storage, listId)
  };
}

/** Reads the remembered list ID only when it still exists in the visible list set. */
export function readValidatedSelectedListId(
  selectedListStorage: SelectedListStorage,
  visibleLists: readonly VisibleList[]
): TodoListId | undefined {
  const selectedListId = selectedListStorage.read();

  if (selectedListId === undefined) {
    return undefined;
  }

  if (visibleLists.some((list) => list.id === selectedListId)) {
    return selectedListId;
  }

  selectedListStorage.clear();

  return undefined;
}

/** Returns browser localStorage when it is available. */
function getBrowserLocalStorage(): Storage | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }

  return window.localStorage;
}

/** Reads the selected list ID from storage without surfacing storage failures. */
function readSelectedListId(storage: Storage | undefined): TodoListId | undefined {
  try {
    return storage?.getItem(selectedListStorageKey) ?? undefined;
  } catch {
    return undefined;
  }
}

/** Writes the selected list ID to storage without surfacing storage failures. */
function writeSelectedListId(storage: Storage | undefined, listId: TodoListId): void {
  try {
    storage?.setItem(selectedListStorageKey, listId);
  } catch {
    return;
  }
}

/** Removes the selected list ID from storage without surfacing storage failures. */
function removeSelectedListId(storage: Storage | undefined): void {
  try {
    storage?.removeItem(selectedListStorageKey);
  } catch {
    return;
  }
}
