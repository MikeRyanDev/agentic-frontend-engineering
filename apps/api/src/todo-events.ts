import { randomUUID } from "node:crypto";

import type { TodoListId, UserId } from "@afe/domain";

import type { ListMemberView, SafeUser, TodoItemView, TodoListView } from "./store.js";

interface TodoEventMetadata {
  readonly eventId: string;
  readonly occurredAt: string;
  readonly actor?: SafeUser;
}

export type TodoEventPayload =
  | {
      readonly type: "todo-list.created";
      readonly listId: TodoListId;
      readonly list: TodoListView;
    }
  | {
      readonly type: "todo.created";
      readonly listId: TodoListId;
      readonly todo: TodoItemView;
    }
  | {
      readonly type: "todo.assigned";
      readonly listId: TodoListId;
      readonly todo: TodoItemView;
    }
  | {
      readonly type: "todo.completed";
      readonly listId: TodoListId;
      readonly todo: TodoItemView;
    }
  | {
      readonly type: "list.member.added";
      readonly listId: TodoListId;
      readonly member: ListMemberView;
    }
  | {
      readonly type: "list.member.removed";
      readonly listId: TodoListId;
      readonly member: ListMemberView;
    };

export type TodoEvent = TodoEventMetadata & TodoEventPayload;

export type TodoEventInput = TodoEventPayload & { readonly actor?: SafeUser };

type TodoEventListener = (event: TodoEvent) => void;

interface TodoEventSubscription {
  readonly userId: UserId;
  readonly listId?: TodoListId;
  readonly listener: TodoEventListener;
}

/** Publishes authenticated TODO events to interested API clients. */
export class TodoEventHub {
  private readonly subscriptions = new Set<TodoEventSubscription>();

  /** Subscribes to all TODO events visible to one authenticated user. */
  public subscribeToUser(userId: UserId, listener: TodoEventListener): () => void {
    return this.subscribe({ userId, listener });
  }

  /** Subscribes to TODO events for one authenticated user's list. */
  public subscribeToList(userId: UserId, listId: TodoListId, listener: TodoEventListener): () => void {
    return this.subscribe({ userId, listId, listener });
  }

  /** Publishes one TODO event to all matching recipient subscriptions. */
  public publish(recipients: readonly UserId[], event: TodoEventInput): void {
    const recipientSet = new Set(recipients);
    const eventWithMetadata = {
      ...event,
      eventId: randomUUID(),
      occurredAt: new Date().toISOString()
    } as TodoEvent;

    for (const subscription of this.subscriptions) {
      if (!matchesSubscription(subscription, recipientSet, eventWithMetadata.listId)) {
        continue;
      }

      subscription.listener(eventWithMetadata);
    }
  }

  /** Adds one subscription and returns its cleanup callback. */
  private subscribe(subscription: TodoEventSubscription): () => void {
    this.subscriptions.add(subscription);

    return () => {
      this.subscriptions.delete(subscription);
    };
  }
}

/** Checks whether a subscription should receive a user/list scoped event. */
function matchesSubscription(
  subscription: TodoEventSubscription,
  recipients: ReadonlySet<UserId>,
  listId: TodoListId
): boolean {
  if (!recipients.has(subscription.userId)) {
    return false;
  }

  return subscription.listId === undefined || subscription.listId === listId;
}
