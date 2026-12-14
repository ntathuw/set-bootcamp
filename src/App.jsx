import { useState } from 'react'
import { Header } from './components/Header'
import { AddInput } from './components/AddInput'
import { SearchBox } from './components/SearchBox'
import { FilterBar } from './components/FilterBar'
import { TodoList } from './components/TodoList'
import { TodoFooter } from './components/TodoFooter'
import { useTodosContext } from './context/TodosContext'
import { useLocalStorage } from './hooks/useLocalStorage'
import { TODOS_ACTIONS } from './reducer/todosReducer'

const FILTER_STORAGE_KEY = 'todo-filter'

export default function App() {
  const { todos, dispatch } = useTodosContext()

  // Bộ lọc cũng phải sống qua F5 -> dùng lại custom hook, không viết lại logic.
  const [filter, setFilter] = useLocalStorage(FILTER_STORAGE_KEY, 'all')

  // Từ khóa tìm kiếm: KHÔNG cần nhớ qua F5, để trong state thường là đủ.
  const [keyword, setKeyword] = useState('')

  // --- Ba con số đều tính lúc render, không state nào cho chúng ---
  const remaining = todos.filter((todo) => !todo.checked).length
  const doneCount = todos.length - remaining
  const total = todos.length

  // Danh sách hiển thị = danh sách gốc đã lọc theo bộ lọc + từ khóa.
  // Chưa dùng useMemo: chưa đo thấy chậm thì chưa memo (slide 48-49).
  const trimmedKeyword = keyword.trim().toLowerCase()
  const visibleTodos = todos.filter((todo) => {
    const matchFilter =
      filter === 'all' ||
      (filter === 'active' && !todo.checked) ||
      (filter === 'done' && todo.checked)

    return matchFilter && todo.label.toLowerCase().includes(trimmedKeyword)
  })

  return (
    <main className="app">
      <section className="card">
        <Header />
        <AddInput />

        <div className="toolbar">
          <SearchBox value={keyword} onChange={setKeyword} />
          <FilterBar
            filter={filter}
            onChange={setFilter}
            doneCount={doneCount}
            onClearCompleted={() => dispatch({ type: TODOS_ACTIONS.CLEARED_COMPLETED })}
          />
        </div>

        <TodoList todos={visibleTodos} keyword={trimmedKeyword} filter={filter} />
        <TodoFooter remaining={remaining} doneCount={doneCount} total={total} />
      </section>

      <p className="hint">
        Thử: tick vài việc → F5 → danh sách và bộ lọc vẫn còn. Không có chữ
        <code>localStorage</code> nào trong <code>App.jsx</code>.
      </p>
    </main>
  )
}
