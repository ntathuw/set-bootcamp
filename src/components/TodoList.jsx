import { TodoItem } from './TodoItem'

export function TodoList({ todos, keyword, filter }) {
  if (todos.length === 0) {
    const message =
      keyword !== ''
        ? `Không tìm thấy việc nào khớp "${keyword}".`
        : filter === 'done'
          ? 'Chưa có việc nào xong. Bấm tick một việc là thấy ở đây.'
          : filter === 'active'
            ? 'Không còn việc nào chưa xong. Quầy sạch rồi.'
            : 'Sổ đang trống. Thêm việc đầu tiên ở ô phía trên.'

    return (
      <ul className="todo-list">
        <li className="empty">{message}</li>
      </ul>
    )
  }

  return (
    <ul className="todo-list">
      {todos.map((todo) => (
        <TodoItem key={todo.id} todo={todo} />
      ))}
    </ul>
  )
}
