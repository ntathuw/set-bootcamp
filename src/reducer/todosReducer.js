// "Thủ quỹ" của pad todo: mọi thay đổi danh sách đi qua đây, không đi đường khác.
// Hàm này PURE: không đọc localStorage, không gọi randomUUID, không new Date,
// không sửa mảng/object đầu vào. Cùng (todos, action) luôn ra cùng kết quả.
export const TODOS_ACTIONS = {
  ADDED: 'added',
  TOGGLED: 'toggled',
  DELETED: 'deleted',
  CLEARED_COMPLETED: 'cleared-completed', // điểm cộng: nút "Xóa việc đã xong"
}

export function todosReducer(todos, action) {
  switch (action.type) {
    case TODOS_ACTIONS.ADDED:
      // id và label do event handler chuẩn bị sẵn rồi mới đưa vào phiếu.
      return [...todos, { id: action.id, label: action.label, checked: false }]

    case TODOS_ACTIONS.TOGGLED:
      // Đổi một phần tử -> map ra mảng mới, phần tử cần đổi là object mới.
      return todos.map((todo) =>
        todo.id === action.id ? { ...todo, checked: !todo.checked } : todo,
      )

    case TODOS_ACTIONS.DELETED:
      return todos.filter((todo) => todo.id !== action.id)

    case TODOS_ACTIONS.CLEARED_COMPLETED:
      return todos.filter((todo) => !todo.checked)

    default:
      throw new Error('Không biết action: ' + action.type)
  }
}
