import { createContext, useContext } from 'react'
import { useTodos } from '../hooks/useTodos'
import { initialTodos } from '../data/initialTodos'

// Context = "loa phát thanh": component ở giữa không cần biết, ai cần thì tự nghe.
// Ở đây chỉ phát { todos, dispatch } - không phát bộ lọc / ô tìm kiếm,
// vì hai thứ đó chỉ App dùng, phát đi chỉ làm component khác render thừa.
const TodosContext = createContext(null)

export function TodosProvider({ children, seed = initialTodos }) {
  const [todos, dispatch] = useTodos(seed)

  // React 19: viết <TodosContext value={...}> thay cho <TodosContext.Provider>
  return <TodosContext value={{ todos, dispatch }}>{children}</TodosContext>
}

export function useTodosContext() {
  const context = useContext(TodosContext)
  if (!context) {
    throw new Error('useTodosContext phải nằm bên trong <TodosProvider>')
  }
  return context
}
