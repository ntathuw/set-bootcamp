import { useTodosContext } from '../context/TodosContext'
import { TODOS_ACTIONS } from '../reducer/todosReducer'

// Không nhận onToggle / onDelete qua props nữa:
// dispatch lấy thẳng từ "loa phát thanh", đỡ chuyền tay qua 3 tầng.
export function TodoItem({ todo }) {
  const { dispatch } = useTodosContext()

  return (
    <li className={todo.checked ? 'todo-item done' : 'todo-item'}>
      <label className="todo-label">
        <input
          type="checkbox"
          checked={todo.checked}
          onChange={() => dispatch({ type: TODOS_ACTIONS.TOGGLED, id: todo.id })}
        />
        <span>{todo.label}</span>
      </label>

      <button
        type="button"
        className="ghost danger small"
        onClick={() => dispatch({ type: TODOS_ACTIONS.DELETED, id: todo.id })}
        aria-label={`Xóa việc: ${todo.label}`}
      >
        Xóa
      </button>
    </li>
  )
}
