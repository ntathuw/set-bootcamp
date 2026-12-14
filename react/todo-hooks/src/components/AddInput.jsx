import { useRef, useState } from 'react'
import { useTodosContext } from '../context/TodosContext'
import { TODOS_ACTIONS } from '../reducer/todosReducer'

// Ô nhập + nút Thêm. Kiểm tra dữ liệu đặt Ở ĐÂY (chỗ nhận dữ liệu),
// không đặt trong reducer: reducer chỉ lo "sổ sách", không lo "giấy tờ bẩn".
export function AddInput() {
  const { dispatch } = useTodosContext()
  const [label, setLabel] = useState('')
  const inputRef = useRef(null)

  function handleSubmit(event) {
    event.preventDefault()
    const text = label.trim()
    if (!text) {
      inputRef.current?.focus()
      return
    }

    // randomUUID sinh trong event handler, KHÔNG sinh trong reducer:
    // reducer phải pure, cùng một phiếu không được ra hai id khác nhau.
    dispatch({ type: TODOS_ACTIONS.ADDED, id: crypto.randomUUID(), label: text })
    setLabel('')
    inputRef.current?.focus()
  }

  return (
    <form className="add-input" onSubmit={handleSubmit}>
      <input
        ref={inputRef}
        value={label}
        onChange={(event) => setLabel(event.target.value)}
        placeholder="Việc cần làm ở quầy…"
        aria-label="Việc cần làm"
      />
      <button type="submit">Thêm</button>
    </form>
  )
}
