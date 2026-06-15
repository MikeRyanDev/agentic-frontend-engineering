import type { FormEvent, ReactElement } from "react";
import { useState } from "react";

import "./styles.css";

type Todo = {
  readonly id: number;
  readonly title: string;
};

/**
 * Renders a deliberately small in-memory todo app.
 */
export function App(): ReactElement {
  const [todoTitle, setTodoTitle] = useState("");
  const [todos, setTodos] = useState<Todo[]>([]);

  /**
   * Adds the current draft todo title to the in-memory list.
   */
  function addTodo(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const title = todoTitle.trim();

    if (title.length === 0) {
      return;
    }

    setTodos((currentTodos) => [...currentTodos, { id: Date.now(), title }]);
    setTodoTitle("");
  }

  return (
    <main className="app-shell">
      <form className="todo-form" onSubmit={addTodo}>
        <label htmlFor="todo-title">Todo</label>
        <div className="todo-entry">
          <input
            id="todo-title"
            onChange={(event) => setTodoTitle(event.target.value)}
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
