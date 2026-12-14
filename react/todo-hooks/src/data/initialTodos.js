// Dữ liệu mồi cho lần đầu mở app (chưa có gì trong localStorage).
// id để cố định, không dùng crypto.randomUUID() ở đây: dữ liệu mẫu phải tất định.
export const initialTodos = [
  { id: 'seed-1', label: 'Soạn bảng giá điện tử cho quầy số 3', checked: false },
  { id: 'seed-2', label: 'Đối chiếu giá sỉ với nhà cung cấp', checked: true },
  { id: 'seed-3', label: 'Dán lại nhãn kệ trái cây', checked: false },
]
