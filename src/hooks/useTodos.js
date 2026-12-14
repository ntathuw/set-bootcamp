import { useCallback } from 'react'
import { useLocalStorage } from './useLocalStorage'
import { todosReducer } from '../reducer/todosReducer'

export const TODOS_STORAGE_KEY = 'todos'

// Ghép hai tầng lại, mỗi tầng một việc:
//   - useLocalStorage: giữ dữ liệu qua F5 (đọc 1 lần, ghi sau mỗi lần đổi)
//   - todosReducer(thuần): quyết định danh sách mới trông thế nào
// Nhờ vậy chỉ có MỘT nguồn sự thật là "todos", không có state thứ hai để lệch.
export function useTodos(initialTodos = []) {
  const [todos, setTodos] = useLocalStorage(TODOS_STORAGE_KEY, initialTodos)

  // dispatch là "quầy tiếp nhận phiếu": nhận action, đưa qua thủ quỹ, ghi sổ.
  // setTodos nhận callback nên luôn đọc được danh sách mới nhất, không cần đưa
  // todos vào dependency.
  const dispatch = useCallback(
    (action) => {
      setTodos((prevTodos) => todosReducer(prevTodos, action))
    },
    [setTodos],
  )

  return [todos, dispatch]
}
