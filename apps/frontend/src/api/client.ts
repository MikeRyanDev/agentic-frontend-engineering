import type {
  ApiErrorBody,
  AuthCredentials,
  AuthSessionResponse,
  ListMemberView,
  TodoId,
  TodoItemView,
  TodoListId,
  TodoListView,
  UserId
} from "./types";

export interface ApiClientOptions {
  readonly fetcher?: typeof fetch;
  readonly signal?: AbortSignal;
}

interface JsonRequestOptions extends ApiClientOptions {
  readonly body?: unknown;
  readonly method?: "DELETE" | "GET" | "POST";
}

export class ApiHttpError extends Error {
  /** Creates a typed API error from a non-2xx HTTP response. */
  public constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly issues?: unknown
  ) {
    super(message);
    this.name = "ApiHttpError";
  }
}

/** Registers a new user and returns the authenticated session user. */
export function register(credentials: AuthCredentials, options: ApiClientOptions = {}): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>("/auth/register", {
    ...options,
    body: credentials,
    method: "POST"
  });
}

/** Logs a user in and returns the authenticated session user. */
export function login(credentials: AuthCredentials, options: ApiClientOptions = {}): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>("/auth/login", {
    ...options,
    body: credentials,
    method: "POST"
  });
}

/** Logs the current user out and clears the cookie-backed session. */
export function logout(options: ApiClientOptions = {}): Promise<void> {
  return requestJson<void>("/auth/logout", {
    ...options,
    method: "POST"
  });
}

/** Returns the current authenticated session user. */
export function getSession(options: ApiClientOptions = {}): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>("/auth/session", {
    ...options,
    method: "GET"
  });
}

/** Returns all lists visible to the current user. */
export function getLists(options: ApiClientOptions = {}): Promise<readonly TodoListView[]> {
  return requestJson<readonly TodoListView[]>("/lists", {
    ...options,
    method: "GET"
  });
}

/** Creates a list with the API-backed title field. */
export function createList(listName: string, options: ApiClientOptions = {}): Promise<TodoListView> {
  return requestJson<TodoListView>("/lists", {
    ...options,
    body: { title: listName },
    method: "POST"
  });
}

/** Returns one visible list by ID. */
export function getList(listId: TodoListId, options: ApiClientOptions = {}): Promise<TodoListView> {
  return requestJson<TodoListView>(`/lists/${encodeURIComponent(listId)}`, {
    ...options,
    method: "GET"
  });
}

/** Returns the members for one visible list. */
export function getListMembers(listId: TodoListId, options: ApiClientOptions = {}): Promise<readonly ListMemberView[]> {
  return requestJson<readonly ListMemberView[]>(`/lists/${encodeURIComponent(listId)}/members`, {
    ...options,
    method: "GET"
  });
}

/** Adds one collaborator to a list by exact username. */
export function addListCollaborator(
  listId: TodoListId,
  username: string,
  options: ApiClientOptions = {}
): Promise<ListMemberView> {
  return requestJson<ListMemberView>(`/lists/${encodeURIComponent(listId)}/members`, {
    ...options,
    body: { username },
    method: "POST"
  });
}

/** Removes one collaborator from a list. */
export function removeListCollaborator(
  listId: TodoListId,
  userId: UserId,
  options: ApiClientOptions = {}
): Promise<void> {
  return requestJson<void>(`/lists/${encodeURIComponent(listId)}/members/${encodeURIComponent(userId)}`, {
    ...options,
    method: "DELETE"
  });
}

/** Creates an item inside one list. */
export function createListItem(
  listId: TodoListId,
  itemTitle: string,
  options: ApiClientOptions = {}
): Promise<TodoItemView> {
  return requestJson<TodoItemView>(`/lists/${encodeURIComponent(listId)}/todos`, {
    ...options,
    body: { title: itemTitle },
    method: "POST"
  });
}

/** Assigns an item to a current list member. */
export function assignListItem(
  listId: TodoListId,
  todoId: TodoId,
  assigneeId: UserId,
  options: ApiClientOptions = {}
): Promise<TodoItemView> {
  return requestJson<TodoItemView>(
    `/lists/${encodeURIComponent(listId)}/todos/${encodeURIComponent(todoId)}/assign`,
    {
      ...options,
      body: { assigneeId },
      method: "POST"
    }
  );
}

/** Completes one open item in a list. */
export function completeListItem(
  listId: TodoListId,
  todoId: TodoId,
  options: ApiClientOptions = {}
): Promise<TodoItemView> {
  return requestJson<TodoItemView>(
    `/lists/${encodeURIComponent(listId)}/todos/${encodeURIComponent(todoId)}/complete`,
    {
      ...options,
      method: "POST"
    }
  );
}

/** Sends one same-origin JSON request and decodes a typed response. */
async function requestJson<Result>(path: string, options: JsonRequestOptions): Promise<Result> {
  const fetcher = options.fetcher ?? fetch;
  const body = options.body === undefined ? undefined : JSON.stringify(options.body);
  const response = await fetcher(path, createRequestInit(options, body));

  if (!response.ok) {
    throw await createApiHttpError(response);
  }

  if (response.status === 204) {
    return undefined as Result;
  }

  return (await response.json()) as Result;
}

/** Builds the fetch init object shared by every API call. */
function createRequestInit(options: JsonRequestOptions, body: string | undefined): RequestInit {
  const init: RequestInit = {
    ...(body === undefined
      ? {}
      : {
          body,
          headers: {
            "Content-Type": "application/json"
          }
        }),
    credentials: "include",
    method: options.method ?? "GET"
  };

  if (options.signal !== undefined) {
    init.signal = options.signal;
  }

  return init;
}

/** Converts a failed HTTP response into a typed API error. */
async function createApiHttpError(response: Response): Promise<ApiHttpError> {
  const body = await readApiErrorBody(response);

  return new ApiHttpError(response.status, body.error, body.message, body.issues);
}

/** Reads an API error body, falling back when the server sends malformed JSON. */
async function readApiErrorBody(response: Response): Promise<ApiErrorBody> {
  try {
    const body = (await response.json()) as unknown;

    if (isApiErrorBody(body)) {
      return body;
    }
  } catch {
    return createFallbackApiErrorBody(response.status);
  }

  return createFallbackApiErrorBody(response.status);
}

/** Creates a stable error body for non-conforming responses. */
function createFallbackApiErrorBody(status: number): ApiErrorBody {
  return {
    error: "HTTP_ERROR",
    message: `Request failed with status ${status}.`
  };
}

/** Checks whether an unknown value has the API error body shape. */
function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (!isRecord(value)) {
    return false;
  }

  return typeof value["error"] === "string" && typeof value["message"] === "string";
}

/** Checks whether an unknown value is a non-null object record. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
