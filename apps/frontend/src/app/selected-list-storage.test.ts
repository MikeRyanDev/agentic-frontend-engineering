import { expect, test } from "vitest";

import { createSelectedListStorage, readValidatedSelectedListId } from "./selected-list-storage";

/** Creates an in-memory Storage-compatible test double. */
function createMemoryStorage(): Storage {
  const values = new Map<string, string>();

  return {
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => Array.from(values.keys())[index] ?? null,
    get length() {
      return values.size;
    },
    removeItem: (key) => values.delete(key),
    setItem: (key, value) => values.set(key, value)
  };
}

test("selected list storage persists and validates only visible list IDs", () => {
  const storage = createMemoryStorage();
  const selectedListStorage = createSelectedListStorage(storage);

  selectedListStorage.write("list-2");

  const selectedListId = readValidatedSelectedListId(selectedListStorage, [
    { id: "list-1" },
    { id: "list-2" }
  ]);

  expect(selectedListId).toBe("list-2");
});

test("selected list storage clears remembered IDs that are no longer visible", () => {
  const storage = createMemoryStorage();
  const selectedListStorage = createSelectedListStorage(storage);

  selectedListStorage.write("hidden-list");

  const selectedListId = readValidatedSelectedListId(selectedListStorage, [{ id: "visible-list" }]);

  expect(selectedListId).toBeUndefined();
  expect(selectedListStorage.read()).toBeUndefined();
});

test("selected list storage tolerates unavailable browser storage", () => {
  const unavailableStorage = {
    getItem: () => {
      throw new Error("blocked");
    },
    removeItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    }
  } as unknown as Storage;
  const selectedListStorage = createSelectedListStorage(unavailableStorage);

  selectedListStorage.write("list-1");

  expect(selectedListStorage.read()).toBeUndefined();
});
