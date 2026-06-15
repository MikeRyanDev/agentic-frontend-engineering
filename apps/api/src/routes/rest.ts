import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";

import type { TodoId, TodoListId, UserId } from "@afe/domain";

import { requireSessionUserId } from "../auth/session.js";
import { createTodoId, createTodoListId } from "../ids.js";
import type { InMemoryTodoRepository } from "../store.js";
import type { TodoEventHub } from "../todo-events.js";

const createListBodySchema = z.object({
  title: z.string().min(1)
});

const createTodoBodySchema = z.object({
  title: z.string().min(1)
});

const addMemberBodySchema = z.object({
  username: z.string().trim().min(1)
});

const assignTodoBodySchema = z.object({
  assigneeId: z.string().min(1)
});

interface RegisterRestRoutesOptions {
  readonly app: FastifyInstance;
  readonly repository: InMemoryTodoRepository;
  readonly events: TodoEventHub;
}

interface ListParams {
  readonly listId: string;
}

interface TodoParams extends ListParams {
  readonly todoId: string;
}

interface MemberParams extends ListParams {
  readonly userId: string;
}

/** Registers health, TODO-list, and TODO-item REST endpoints. */
export function registerRestRoutes(options: RegisterRestRoutesOptions): void {
  const { app, events, repository } = options;

  app.get(
    "/health",
    /** Returns API process health for smoke tests and monitors. */
    () => {
      return { ok: true };
    }
  );

  app.post(
    "/lists",
    /** Creates a TODO list for the authenticated user. */
    (request, reply) => {
      const body = createListBodySchema.parse(request.body);
      const userId = requireSessionUserId(request);
      const list = repository.createList({
        id: createTodoListId(),
        title: body.title,
        createdBy: userId,
        now: new Date().toISOString()
      });
      const listView = repository.toTodoListView(list);

      events.publish([userId], {
        type: "todo-list.created",
        listId: listView.id,
        actor: repository.getSafeUser(userId),
        list: listView
      });

      return reply.code(201).send(listView);
    }
  );

  app.get(
    "/lists",
    /** Returns TODO lists visible to the authenticated user. */
    (request) => {
      return repository.listListViewsForUser(requireSessionUserId(request));
    }
  );

  app.get(
    "/lists/:listId",
    /** Returns one TODO list visible to the authenticated user. */
    (request: FastifyRequest<{ Params: ListParams }>) => {
      return repository.getListViewForUser(request.params.listId as TodoListId, requireSessionUserId(request));
    }
  );

  app.get(
    "/lists/:listId/members",
    /** Returns members for one TODO list visible to the authenticated user. */
    (request: FastifyRequest<{ Params: ListParams }>) => {
      return repository.listMemberViewsForUser(request.params.listId as TodoListId, requireSessionUserId(request));
    }
  );

  app.post(
    "/lists/:listId/members",
    /** Adds a collaborator by username when the authenticated user owns the list. */
    (request: FastifyRequest<{ Body: unknown; Params: ListParams }>, reply) => {
      const body = addMemberBodySchema.parse(request.body);
      const actorId = requireSessionUserId(request);
      const member = repository.addListMemberByUsername({
        listId: request.params.listId as TodoListId,
        actorId,
        username: body.username,
        now: new Date().toISOString()
      });

      events.publish(repository.listMemberUserIds(request.params.listId as TodoListId), {
        type: "list.member.added",
        listId: request.params.listId as TodoListId,
        actor: repository.getSafeUser(actorId),
        member
      });

      return reply.code(201).send(member);
    }
  );

  app.delete(
    "/lists/:listId/members/:userId",
    /** Removes a collaborator and notifies pre-removal members. */
    (request: FastifyRequest<{ Params: MemberParams }>, reply) => {
      const actorId = requireSessionUserId(request);
      const listId = request.params.listId as TodoListId;
      const recipients = repository.listMemberUserIdsForUser(listId, actorId);
      const member = repository.removeListMember({
        listId,
        actorId,
        userId: request.params.userId as UserId
      });

      events.publish(recipients, {
        type: "list.member.removed",
        listId,
        actor: repository.getSafeUser(actorId),
        member
      });

      return reply.code(204).send();
    }
  );

  app.post(
    "/lists/:listId/todos",
    /** Creates a TODO item inside a list visible to the authenticated user. */
    (request: FastifyRequest<{ Body: unknown; Params: ListParams }>, reply) => {
      const body = createTodoBodySchema.parse(request.body);
      const userId = requireSessionUserId(request);
      const listId = request.params.listId as TodoListId;
      const todo = repository.addTodo({
        id: createTodoId(),
        listId,
        title: body.title,
        createdBy: userId,
        now: new Date().toISOString()
      });
      const todoView = repository.toTodoItemView(todo);

      events.publish(repository.listMemberUserIds(listId), {
        type: "todo.created",
        listId,
        actor: repository.getSafeUser(userId),
        todo: todoView
      });

      return reply.code(201).send(todoView);
    }
  );

  app.post(
    "/lists/:listId/todos/:todoId/assign",
    /** Assigns a TODO to a current collaborator while preserving the actor. */
    (request: FastifyRequest<{ Body: unknown; Params: TodoParams }>) => {
      const body = assignTodoBodySchema.parse(request.body);
      const actorId = requireSessionUserId(request);
      const listId = request.params.listId as TodoListId;
      const todo = repository.assignTodo({
        listId,
        todoId: request.params.todoId as TodoId,
        actorId,
        assigneeId: body.assigneeId as UserId,
        now: new Date().toISOString()
      });
      const todoView = repository.toTodoItemView(todo);

      events.publish(repository.listMemberUserIds(listId), {
        type: "todo.assigned",
        listId,
        actor: repository.getSafeUser(actorId),
        todo: todoView
      });

      return todoView;
    }
  );

  app.post(
    "/lists/:listId/todos/:todoId/complete",
    /** Marks a TODO complete on behalf of the authenticated user. */
    (request: FastifyRequest<{ Body: unknown; Params: TodoParams }>) => {
      const userId = requireSessionUserId(request);
      const listId = request.params.listId as TodoListId;
      const todo = repository.completeTodo({
        listId,
        todoId: request.params.todoId as TodoId,
        completedBy: userId,
        now: new Date().toISOString()
      });
      const todoView = repository.toTodoItemView(todo);

      events.publish(repository.listMemberUserIds(listId), {
        type: "todo.completed",
        listId,
        actor: repository.getSafeUser(userId),
        todo: todoView
      });

      return todoView;
    }
  );
}
