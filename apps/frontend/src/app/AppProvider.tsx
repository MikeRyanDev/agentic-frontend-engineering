import {
  createContext,
  type ReactElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { useLocation } from "react-router";

import {
  addListCollaborator,
  ApiHttpError,
  assignListItem,
  completeListItem,
  createList,
  createListItem,
  getLists,
  getSession,
  login,
  logout,
  register,
  removeListCollaborator
} from "../api/client.js";
import { buildRealtimeUrl, parseRealtimeMessage } from "../api/realtime.js";
import type {
  AuthCredentials,
  AuthUser,
  ConnectionState,
  ListMemberView,
  TodoId,
  TodoItemView,
  TodoListId,
  TodoListView,
  TodoRealtimeEvent,
  TodoRealtimeMessage,
  UserId
} from "../api/types.js";
import { createSelectedListStorage } from "./selected-list-storage.js";
import {
  applyTodoRealtimeMessage,
  clearListHighlight,
  clearLostAccess,
  clearNeedsRefetch,
  createTodoListsState,
  type TodoListsState
} from "../state/todo-state.js";

type AuthState =
  | {
      readonly status: "checking";
    }
  | {
      readonly status: "unauthenticated";
    }
  | {
      readonly status: "authenticated";
      readonly user: AuthUser;
    };

type ListsLoadState =
  | {
      readonly status: "idle";
    }
  | {
      readonly status: "loading";
    }
  | {
      readonly status: "ready";
    }
  | {
      readonly message: string;
      readonly status: "error";
    };

export interface MutationResult<Value = void> {
  readonly error?: string;
  readonly ok: boolean;
  readonly value?: Value;
}

export interface AppContextValue {
  readonly activeListId?: TodoListId;
  readonly addCollaborator: (listId: TodoListId, username: string) => Promise<MutationResult<ListMemberView>>;
  readonly addItem: (listId: TodoListId, title: string) => Promise<MutationResult<TodoItemView>>;
  readonly assignItem: (
    listId: TodoListId,
    todoId: TodoId,
    assigneeId: UserId
  ) => Promise<MutationResult<TodoItemView>>;
  readonly auth: AuthState;
  readonly clearLostAccessMessage: () => void;
  readonly completeItem: (listId: TodoListId, todoId: TodoId) => Promise<MutationResult<TodoItemView>>;
  readonly connection: ConnectionState;
  readonly createTodoList: (title: string) => Promise<MutationResult<TodoListView>>;
  readonly highlightedListIds: readonly TodoListId[];
  readonly isMobile: boolean;
  readonly lists: readonly TodoListView[];
  readonly listsLoad: ListsLoadState;
  readonly loginWithPassword: (credentials: AuthCredentials) => Promise<MutationResult<AuthUser>>;
  readonly lostAccessMessage?: string;
  readonly registerWithPassword: (credentials: AuthCredentials) => Promise<MutationResult<AuthUser>>;
  readonly removeCollaborator: (listId: TodoListId, userId: UserId) => Promise<MutationResult>;
  readonly selectedListStorage: ReturnType<typeof createSelectedListStorage>;
  readonly signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const selectedListStorage = createSelectedListStorage();

/** Provides authenticated app state, REST mutations, and realtime list synchronization. */
export function AppProvider({ children }: { readonly children: ReactNode }): ReactElement {
  const location = useLocation();
  const activeListId = getRouteListId(location.pathname);
  const [auth, setAuth] = useState<AuthState>({ status: "checking" });
  const [todoState, setTodoState] = useState<TodoListsState>(() => createTodoListsState());
  const [listsLoad, setListsLoad] = useState<ListsLoadState>({ status: "idle" });
  const [lostAccessMessage, setLostAccessMessage] = useState<string | undefined>();
  const isMobile = useIsMobileViewport();
  const user = auth.status === "authenticated" ? auth.user : undefined;
  const viewedListId = activeListId;

  useEffect(
    /** Checks the cookie-backed session once on initial app load. */
    () => {
      const controller = new AbortController();

      getSession({ signal: controller.signal })
        .then((session) => {
          setAuth({ status: "authenticated", user: session.user });
        })
        .catch((error: unknown) => {
          if (isAbortError(error)) {
            return;
          }

          setAuth({ status: "unauthenticated" });
        });

      return () => {
        controller.abort();
      };
    },
    []
  );

  const refreshLists = useCallback(
    /** Reloads all visible lists from REST and replaces the canonical snapshot. */
    async (signal?: AbortSignal): Promise<void> => {
      setListsLoad({ status: "loading" });

      try {
        const lists = await getLists(signal === undefined ? {} : { signal });
        setTodoState(createTodoListsState(lists));
        setListsLoad({ status: "ready" });
      } catch (error: unknown) {
        if (isAbortError(error)) {
          return;
        }

        if (isUnauthenticatedError(error)) {
          setAuth({ status: "unauthenticated" });
          setListsLoad({ status: "idle" });
          return;
        }

        setListsLoad({
          message: getReadableErrorMessage(error, "Lists could not be loaded."),
          status: "error"
        });
      }
    },
    []
  );

  useEffect(
    /** Loads visible lists whenever an authenticated session becomes available. */
    () => {
      if (auth.status !== "authenticated") {
        return;
      }

      const controller = new AbortController();

      void refreshLists(controller.signal);

      return () => {
        controller.abort();
      };
    },
    [auth.status, refreshLists]
  );

  const applyRealtimeMessage = useCallback(
    /** Applies a websocket message through the canonical state reducer. */
    (message: TodoRealtimeMessage): void => {
      if (user === undefined) {
        return;
      }

      setTodoState((current) =>
        applyTodoRealtimeMessage(current, message, {
          currentUserId: user.id,
          ...createViewedListOption(getViewedListIdForMessage(message, viewedListId, user.id))
        })
      );
    },
    [user, viewedListId]
  );

  const allListsConnection = useRealtimeStream({
    enabled: user !== undefined,
    onMessage: applyRealtimeMessage,
    path: "/lists/events"
  });
  const detailConnection = useRealtimeStream({
    enabled: user !== undefined && activeListId !== undefined,
    onMessage: applyRealtimeMessage,
    ...(activeListId === undefined ? {} : { path: `/lists/${encodeURIComponent(activeListId)}/events` })
  });

  useEffect(
    /** Clears off-screen update state once the corresponding list is viewed. */
    () => {
      if (activeListId === undefined) {
        return;
      }

      selectedListStorage.write(activeListId);
      setTodoState((current) => clearListHighlight(current, activeListId));
    },
    [activeListId]
  );

  useEffect(
    /** Clears temporary list highlights after a short period. */
    () => {
      if (todoState.highlightedListIds.length === 0) {
        return;
      }

      const timeoutId = window.setTimeout(() => {
        setTodoState((current) => ({
          ...current,
          highlightedListIds: []
        }));
      }, 4500);

      return () => {
        window.clearTimeout(timeoutId);
      };
    },
    [todoState.highlightedListIds]
  );

  useEffect(
    /** Refetches visible lists when realtime reports an unknown list event. */
    () => {
      if (!todoState.needsRefetch || auth.status !== "authenticated") {
        return;
      }

      const controller = new AbortController();

      void refreshLists(controller.signal).then(() => {
        setTodoState((current) => clearNeedsRefetch(current));
      });

      return () => {
        controller.abort();
      };
    },
    [auth.status, refreshLists, todoState.needsRefetch]
  );

  useEffect(
    /** Converts lost-access reducer signals into a route-level status message. */
    () => {
      if (todoState.lostAccess === undefined) {
        return;
      }

      setLostAccessMessage("You no longer have access to that list");
      setTodoState((current) => clearLostAccess(current));
    },
    [todoState.lostAccess]
  );

  const loginWithPassword = useCallback(
    /** Authenticates with username and password. */
    async (credentials: AuthCredentials): Promise<MutationResult<AuthUser>> => {
      try {
        const session = await login(credentials);
        setAuth({ status: "authenticated", user: session.user });
        return { ok: true, value: session.user };
      } catch (error: unknown) {
        return {
          error: getLoginErrorMessage(error),
          ok: false
        };
      }
    },
    []
  );

  const registerWithPassword = useCallback(
    /** Registers a password user and accepts the API-created session. */
    async (credentials: AuthCredentials): Promise<MutationResult<AuthUser>> => {
      try {
        const session = await register(credentials);
        setAuth({ status: "authenticated", user: session.user });
        return { ok: true, value: session.user };
      } catch (error: unknown) {
        return {
          error: getRegisterErrorMessage(error),
          ok: false
        };
      }
    },
    []
  );

  const signOut = useCallback(
    /** Logs the user out and clears authenticated list state. */
    async (): Promise<void> => {
      try {
        await logout();
      } finally {
        selectedListStorage.clear();
        setLostAccessMessage(undefined);
        setTodoState(createTodoListsState());
        setAuth({ status: "unauthenticated" });
        setListsLoad({ status: "idle" });
      }
    },
    []
  );

  const createTodoList = useCallback(
    /** Creates a new list after REST confirmation. */
    async (title: string): Promise<MutationResult<TodoListView>> => {
      try {
        const list = await createList(title);
        setTodoState((current) => upsertListWithoutHighlight(current, list));
        return { ok: true, value: list };
      } catch (error: unknown) {
        return { error: getReadableErrorMessage(error, "List could not be created."), ok: false };
      }
    },
    []
  );

  const addItem = useCallback(
    /** Creates an item after REST confirmation. */
    async (listId: TodoListId, title: string): Promise<MutationResult<TodoItemView>> => {
      try {
        const todo = await createListItem(listId, title);
        setTodoState((current) => upsertTodoWithoutHighlight(current, listId, todo));
        return { ok: true, value: todo };
      } catch (error: unknown) {
        return { error: getReadableErrorMessage(error, "Item could not be added."), ok: false };
      }
    },
    []
  );

  const assignItem = useCallback(
    /** Assigns an item after REST confirmation. */
    async (listId: TodoListId, todoId: TodoId, assigneeId: UserId): Promise<MutationResult<TodoItemView>> => {
      try {
        const todo = await assignListItem(listId, todoId, assigneeId);
        setTodoState((current) => upsertTodoWithoutHighlight(current, listId, todo));
        return { ok: true, value: todo };
      } catch (error: unknown) {
        return { error: getReadableErrorMessage(error, "Item could not be assigned."), ok: false };
      }
    },
    []
  );

  const completeItem = useCallback(
    /** Completes an item after REST confirmation. */
    async (listId: TodoListId, todoId: TodoId): Promise<MutationResult<TodoItemView>> => {
      try {
        const todo = await completeListItem(listId, todoId);
        setTodoState((current) => upsertTodoWithoutHighlight(current, listId, todo));
        return { ok: true, value: todo };
      } catch (error: unknown) {
        return { error: getReadableErrorMessage(error, "Item could not be completed."), ok: false };
      }
    },
    []
  );

  const addCollaborator = useCallback(
    /** Adds a collaborator after REST confirmation. */
    async (listId: TodoListId, username: string): Promise<MutationResult<ListMemberView>> => {
      try {
        const member = await addListCollaborator(listId, username);
        setTodoState((current) => upsertMemberWithoutHighlight(current, listId, member));
        return { ok: true, value: member };
      } catch (error: unknown) {
        return { error: getMemberErrorMessage(error), ok: false };
      }
    },
    []
  );

  const removeCollaborator = useCallback(
    /** Removes a collaborator after REST confirmation. */
    async (listId: TodoListId, userId: UserId): Promise<MutationResult> => {
      try {
        await removeListCollaborator(listId, userId);
        setTodoState((current) => removeMemberWithoutHighlight(current, listId, userId));
        return { ok: true };
      } catch (error: unknown) {
        return { error: getMemberErrorMessage(error), ok: false };
      }
    },
    []
  );

  const value = useMemo<AppContextValue>(
    /** Builds the context value shared by app routes. */
    () => ({
      ...(activeListId === undefined ? {} : { activeListId }),
      addCollaborator,
      addItem,
      assignItem,
      auth,
      clearLostAccessMessage: () => setLostAccessMessage(undefined),
      completeItem,
      connection: combineConnections(allListsConnection, detailConnection),
      createTodoList,
      highlightedListIds: todoState.highlightedListIds,
      isMobile,
      lists: todoState.lists,
      listsLoad,
      loginWithPassword,
      ...(lostAccessMessage === undefined ? {} : { lostAccessMessage }),
      registerWithPassword,
      removeCollaborator,
      selectedListStorage,
      signOut
    }),
    [
      activeListId,
      addCollaborator,
      addItem,
      allListsConnection,
      assignItem,
      auth,
      completeItem,
      createTodoList,
      detailConnection,
      isMobile,
      listsLoad,
      loginWithPassword,
      lostAccessMessage,
      registerWithPassword,
      removeCollaborator,
      signOut,
      todoState.highlightedListIds,
      todoState.lists
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

/** Returns the app context or fails fast when a route is missing the provider. */
export function useApp(): AppContextValue {
  const context = useContext(AppContext);

  if (context === undefined) {
    throw new Error("useApp must be used within AppProvider.");
  }

  return context;
}

interface RealtimeStreamOptions {
  readonly enabled: boolean;
  readonly onMessage: (message: TodoRealtimeMessage) => void;
  readonly path?: string;
}

/** Maintains one websocket stream with cleanup and bounded reconnect attempts. */
function useRealtimeStream(options: RealtimeStreamOptions): ConnectionState {
  const { enabled, onMessage, path } = options;
  const [connection, setConnection] = useState<ConnectionState>({ status: "idle" });
  const onMessageRef = useRef(onMessage);

  useEffect(
    /** Keeps websocket callbacks pointed at the latest message handler. */
    () => {
      onMessageRef.current = onMessage;
    },
    [onMessage]
  );

  useEffect(
    /** Opens, reconnects, and closes one websocket stream. */
    () => {
      if (!enabled || path === undefined || typeof WebSocket === "undefined") {
        setConnection({ status: "idle" });
        return;
      }

      let closedByCleanup = false;
      let attempts = 0;
      let reconnectTimer: number | undefined;
      let socket: WebSocket | undefined;

      const connect = (): void => {
        setConnection({ status: attempts === 0 ? "connecting" : "reconnecting" });
        socket = new WebSocket(buildRealtimeUrl(path));

        socket.onopen = () => {
          attempts = 0;
          setConnection({ status: "open" });
        };

        socket.onmessage = (event: MessageEvent<string>) => {
          const result = parseRealtimeMessage(event.data);

          if (result.ok) {
            onMessageRef.current(result.message);
          }
        };

        socket.onerror = () => {
          setConnection({ reason: "Realtime connection failed.", status: "closed" });
        };

        socket.onclose = () => {
          if (closedByCleanup) {
            return;
          }

          attempts += 1;

          if (attempts > 5) {
            setConnection({ reason: "Realtime updates are currently unavailable.", status: "failed" });
            return;
          }

          setConnection({ reason: "Realtime updates disconnected.", status: "reconnecting" });
          reconnectTimer = window.setTimeout(connect, Math.min(1000 * attempts, 5000));
        };
      };

      connect();

      return () => {
        closedByCleanup = true;

        if (reconnectTimer !== undefined) {
          window.clearTimeout(reconnectTimer);
        }

        socket?.close();
      };
    },
    [enabled, path]
  );

  return connection;
}

/** Watches the viewport for the mobile app layout breakpoint. */
function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => readIsMobileViewport());

  useEffect(
    /** Subscribes to viewport breakpoint changes. */
    () => {
      if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
        return;
      }

      const query = window.matchMedia("(max-width: 767px)");
      const handleChange = (): void => setIsMobile(query.matches);

      handleChange();
      query.addEventListener("change", handleChange);

      return () => {
        query.removeEventListener("change", handleChange);
      };
    },
    []
  );

  return isMobile;
}

/** Reads the current mobile breakpoint with a desktop default for tests. */
function readIsMobileViewport(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }

  return window.matchMedia("(max-width: 767px)").matches;
}

/** Extracts the list ID from the route path when the detail route is active. */
function getRouteListId(pathname: string): TodoListId | undefined {
  const match = /^\/lists\/([^/]+)$/.exec(pathname);

  if (match?.[1] === undefined || match[1] === "new") {
    return undefined;
  }

  return decodeURIComponent(match[1]);
}

/** Suppresses off-screen highlights for the current user's own realtime events. */
function getViewedListIdForMessage(
  message: TodoRealtimeMessage,
  viewedListId: TodoListId | undefined,
  currentUserId: UserId
): TodoListId | undefined {
  if (isRealtimeEvent(message) && message.actor?.id === currentUserId) {
    return message.listId;
  }

  return viewedListId;
}

/** Returns a reducer options fragment only when a viewed list ID exists. */
function createViewedListOption(viewedListId: TodoListId | undefined): { readonly viewedListId?: TodoListId } {
  return viewedListId === undefined ? {} : { viewedListId };
}

/** Checks whether a realtime message is an incremental event. */
function isRealtimeEvent(message: TodoRealtimeMessage): message is TodoRealtimeEvent {
  return message.type !== "todo-lists.snapshot" && message.type !== "todo-list.snapshot";
}

/** Combines all active realtime streams into one app-level connection state. */
function combineConnections(primary: ConnectionState, secondary: ConnectionState): ConnectionState {
  if (isDegradedConnection(primary)) {
    return primary;
  }

  if (isDegradedConnection(secondary)) {
    return secondary;
  }

  if (primary.status === "open" || secondary.status === "open") {
    return { status: "open" };
  }

  if (primary.status === "connecting" || secondary.status === "connecting") {
    return { status: "connecting" };
  }

  return { status: "idle" };
}

/** Checks whether a connection state should be shown as degraded. */
function isDegradedConnection(connection: ConnectionState): boolean {
  return connection.status === "closed" || connection.status === "reconnecting" || connection.status === "failed";
}

/** Inserts or replaces a list without remote-change highlighting. */
function upsertListWithoutHighlight(state: TodoListsState, list: TodoListView): TodoListsState {
  return {
    ...state,
    lists: upsertList(state.lists, list)
  };
}

/** Inserts or replaces a todo without remote-change highlighting. */
function upsertTodoWithoutHighlight(
  state: TodoListsState,
  listId: TodoListId,
  todo: TodoItemView
): TodoListsState {
  const list = state.lists.find((candidate) => candidate.id === listId);

  if (list === undefined) {
    return {
      ...state,
      needsRefetch: true
    };
  }

  return upsertListWithoutHighlight(state, {
    ...list,
    todos: upsertTodo(list.todos, todo)
  });
}

/** Inserts or replaces a member without remote-change highlighting. */
function upsertMemberWithoutHighlight(
  state: TodoListsState,
  listId: TodoListId,
  member: ListMemberView
): TodoListsState {
  const list = state.lists.find((candidate) => candidate.id === listId);

  if (list === undefined) {
    return {
      ...state,
      needsRefetch: true
    };
  }

  return upsertListWithoutHighlight(state, {
    ...list,
    members: upsertMember(list.members, member)
  });
}

/** Removes a member without remote-change highlighting. */
function removeMemberWithoutHighlight(state: TodoListsState, listId: TodoListId, userId: UserId): TodoListsState {
  const list = state.lists.find((candidate) => candidate.id === listId);

  if (list === undefined) {
    return state;
  }

  return upsertListWithoutHighlight(state, {
    ...list,
    members: list.members.filter((member) => member.userId !== userId)
  });
}

/** Inserts or replaces a list by ID. */
function upsertList(lists: readonly TodoListView[], list: TodoListView): readonly TodoListView[] {
  if (!lists.some((candidate) => candidate.id === list.id)) {
    return [...lists, list];
  }

  return lists.map((candidate) => (candidate.id === list.id ? list : candidate));
}

/** Inserts or replaces a todo by ID. */
function upsertTodo(todos: readonly TodoItemView[], todo: TodoItemView): readonly TodoItemView[] {
  if (!todos.some((candidate) => candidate.id === todo.id)) {
    return [...todos, todo];
  }

  return todos.map((candidate) => (candidate.id === todo.id ? todo : candidate));
}

/** Inserts or replaces a member by user ID. */
function upsertMember(members: readonly ListMemberView[], member: ListMemberView): readonly ListMemberView[] {
  if (!members.some((candidate) => candidate.userId === member.userId)) {
    return [...members, member];
  }

  return members.map((candidate) => (candidate.userId === member.userId ? member : candidate));
}

/** Checks whether an error came from an aborted request. */
function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

/** Checks whether an API error means the session is absent or expired. */
function isUnauthenticatedError(error: unknown): boolean {
  return error instanceof ApiHttpError && error.status === 401;
}

/** Returns the login-specific error text required by the product plan. */
function getLoginErrorMessage(error: unknown): string {
  if (error instanceof ApiHttpError && error.code === "RATE_LIMITED") {
    return error.message;
  }

  return "Invalid username or password.";
}

/** Returns the register-specific field or form error text. */
function getRegisterErrorMessage(error: unknown): string {
  if (error instanceof ApiHttpError && error.code === "USERNAME_EXISTS") {
    return "Username is already taken.";
  }

  return getReadableErrorMessage(error, "Account could not be created.");
}

/** Returns member-management error text matched to known API codes. */
function getMemberErrorMessage(error: unknown): string {
  if (error instanceof ApiHttpError) {
    if (error.code === "USER_NOT_FOUND") {
      return "Username was not found.";
    }

    if (error.code === "MEMBER_ALREADY_EXISTS") {
      return "That collaborator is already on this list.";
    }

    if (error.code === "FORBIDDEN") {
      return "Only the owner can manage collaborators.";
    }

    if (error.code === "OWNER_CANNOT_BE_REMOVED") {
      return "The owner cannot be removed.";
    }
  }

  return getReadableErrorMessage(error, "Collaborator change failed.");
}

/** Returns a readable fallback message for unknown mutation failures. */
function getReadableErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiHttpError) {
    return error.message;
  }

  return fallback;
}
