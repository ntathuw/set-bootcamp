import { describe, expect, it } from 'vitest'
import { TODOS_ACTIONS, todosReducer } from './todosReducer'

const todo = (id, checked = false) => ({ id, label: 'việc ' + id, checked })

describe('todosReducer — bốn loại phiếu', () => {
  it('added: thêm vào cuối, mặc định chưa xong', () => {
    const before = [todo('a')]
    const after = todosReducer(before, { type: TODOS_ACTIONS.ADDED, id: 'b', label: 'Soạn bảng giá' })

    expect(after).toHaveLength(2)
    expect(after[1]).toEqual({ id: 'b', label: 'Soạn bảng giá', checked: false })
  })

  it('toggled: chỉ đổi đúng một việc', () => {
    const before = [todo('a'), todo('b', true)]
    const after = todosReducer(before, { type: TODOS_ACTIONS.TOGGLED, id: 'b' })

    expect(after[1].checked).toBe(false)
    expect(after[0]).toBe(before[0]) // việc không liên quan giữ nguyên tham chiếu
  })

  it('deleted: bỏ đúng việc cần xóa', () => {
    const before = [todo('a'), todo('b')]
    const after = todosReducer(before, { type: TODOS_ACTIONS.DELETED, id: 'a' })

    expect(after).toEqual([before[1]])
  })

  it('cleared-completed: chỉ còn việc chưa xong', () => {
    const before = [todo('a', true), todo('b'), todo('c', true)]
    const after = todosReducer(before, { type: TODOS_ACTIONS.CLEARED_COMPLETED })

    expect(after.map((t) => t.id)).toEqual(['b'])
  })

  it('action lạ: báo lỗi to, không im lặng', () => {
    expect(() => todosReducer([], { type: 'khong-biet' })).toThrow(/Không biết action/)
  })
})

describe('todosReducer — luật pure', () => {
  it('không sửa mảng và object đầu vào (Object.freeze sẽ ném lỗi nếu có ai sửa)', () => {
    const before = Object.freeze([Object.freeze(todo('a')), Object.freeze(todo('b', true))])

    expect(() => todosReducer(before, { type: TODOS_ACTIONS.TOGGLED, id: 'a' })).not.toThrow()
    expect(() => todosReducer(before, { type: TODOS_ACTIONS.ADDED, id: 'z', label: 'x' })).not.toThrow()
    expect(() => todosReducer(before, { type: TODOS_ACTIONS.DELETED, id: 'a' })).not.toThrow()
    expect(before[0].checked).toBe(false)
    expect(before).toHaveLength(2)
  })

  it('cùng đầu vào, cùng đầu ra (gọi nhiều lần như StrictMode)', () => {
    const before = [todo('a')]
    const action = { type: TODOS_ACTIONS.ADDED, id: 'b', label: 'Soạn bảng giá' }

    expect(todosReducer(before, action)).toEqual(todosReducer(before, action))
  })
})
