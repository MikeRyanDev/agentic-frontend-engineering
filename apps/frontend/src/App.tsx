import type { ChangeEvent, FormEvent, ReactElement } from "react";
import { useReducer, useState } from "react";

import "./styles.css";

type Todo = {
  readonly id: number;
  readonly title: string;
};

type TodoState = {
  readonly nextTodoId: number;
  readonly todos: readonly Todo[];
};

type TodoAction = {
  readonly title: string;
  readonly type: "todo-added";
};

const initialTodoState: TodoState = {
  nextTodoId: 1,
  todos: []
};

/**
 * Creates the next todo item from a known id and draft title.
 */
function createTodo(id: number, title: string): Todo {
  return {
    id,
    title
  };
}

/**
 * Applies todo state transitions for the simple in-memory app.
 */
function todoReducer(state: TodoState, action: TodoAction): TodoState {
  switch (action.type) {
    case "todo-added":
      return {
        nextTodoId: state.nextTodoId + 1,
        todos: [...state.todos, createTodo(state.nextTodoId, action.title)]
      };
  }
}

/**
 * Renders a deliberately small in-memory todo app.
 */
export function App(): ReactElement {
  const [todoTitle, setTodoTitle] = useState("");
  const [todoState, dispatchTodoAction] = useReducer(todoReducer, initialTodoState);

  /**
   * Stores the current todo title draft.
   */
  function updateTodoTitle(event: ChangeEvent<HTMLInputElement>): void {
    setTodoTitle(event.target.value);
  }

  /**
   * Adds the current draft todo title to the in-memory list.
   */
  function addTodo(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const title = todoTitle.trim();

    if (title.length === 0) {
      return;
    }

    dispatchTodoAction({ title, type: "todo-added" });
    setTodoTitle("");
  }

  return (
    <main className="app-shell">
      <form className="todo-form" onSubmit={addTodo}>
        <label htmlFor="todo-title">Todo</label>
        <div className="todo-entry">
          <input
            id="todo-title"
            onChange={updateTodoTitle}
            placeholder="Add a todo"
            type="text"
            value={todoTitle}
          />
          <button type="submit">Add</button>
        </div>
      </form>

      <ul aria-label="Todos" className="todo-list">
        {todoState.todos.map((todo) => (
          <li key={todo.id}>{todo.title}</li>
        ))}
      </ul>
    </main>
  );
}
