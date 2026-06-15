import type { ChangeEvent, FormEvent, ReactElement } from "react";
import { useRef, useState } from "react";

import "./styles.css";

type Todo = {
  readonly id: number;
  readonly title: string;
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
 * Renders a deliberately small in-memory todo app.
 */
export function App(): ReactElement {
  const [todoTitle, setTodoTitle] = useState("");
  const [todos, setTodos] = useState<Todo[]>([]);
  const nextTodoId = useRef(1);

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

    const todo = createTodo(nextTodoId.current, title);

    nextTodoId.current += 1;
    setTodos((currentTodos) => [...currentTodos, todo]);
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

      <ul className="todo-list">
        {todos.map((todo) => (
          <li key={todo.id}>{todo.title}</li>
        ))}
      </ul>
    </main>
  );
}
