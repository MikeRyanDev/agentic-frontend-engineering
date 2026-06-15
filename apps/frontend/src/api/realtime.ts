import type { TodoRealtimeMessage } from "./types";

interface RealtimeLocation {
  readonly host: string;
  readonly protocol: string;
}

export type RealtimeParseResult =
  | {
      readonly ok: true;
      readonly message: TodoRealtimeMessage;
    }
  | {
      readonly ok: false;
      readonly error: string;
    };

/** Builds a same-origin websocket URL for a realtime API path. */
export function buildRealtimeUrl(path: string, location: RealtimeLocation = window.location): string {
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return `${protocol}//${location.host}${normalizedPath}`;
}

/** Parses and lightly validates one websocket message payload. */
export function parseRealtimeMessage(data: string): RealtimeParseResult {
  try {
    const payload = JSON.parse(data) as unknown;

    if (isTodoRealtimeMessage(payload)) {
      return {
        message: payload,
        ok: true
      };
    }
  } catch {
    return {
      error: "Realtime message was not valid JSON.",
      ok: false
    };
  }

  return {
    error: "Unsupported realtime message type.",
    ok: false
  };
}

/** Checks whether an unknown payload has a supported realtime message type. */
function isTodoRealtimeMessage(payload: unknown): payload is TodoRealtimeMessage {
  if (!isRecord(payload) || typeof payload["type"] !== "string") {
    return false;
  }

  if (payload["type"] === "todo-lists.snapshot") {
    return Array.isArray(payload["lists"]);
  }

  if (payload["type"] === "todo-list.snapshot") {
    return isRecord(payload["list"]);
  }

  if (payload["type"] === "todo-list.created") {
    return typeof payload["listId"] === "string" && isRecord(payload["list"]);
  }

  if (isTodoItemEventType(payload["type"])) {
    return typeof payload["listId"] === "string" && isRecord(payload["todo"]);
  }

  if (isListMemberEventType(payload["type"])) {
    return typeof payload["listId"] === "string" && isRecord(payload["member"]);
  }

  return false;
}

/** Checks whether a string is one of the supported item event types. */
function isTodoItemEventType(type: string): boolean {
  return type === "todo.created" || type === "todo.assigned" || type === "todo.completed";
}

/** Checks whether a string is one of the supported member event types. */
function isListMemberEventType(type: string): boolean {
  return type === "list.member.added" || type === "list.member.removed";
}

/** Checks whether an unknown value is a non-null object record. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
