import { useEffect, useState } from 'react'

// Đọc kho MỘT lần (lazy initializer), ghi kho SAU mỗi lần state đổi (useEffect).
// Tránh đúng hai lỗi ở slide 6:
//   - không JSON.parse(localStorage.getItem(...)) trực tiếp trong useState (null -> sập)
//   - không ghi kho trong event handler (todos lúc đó vẫn là ảnh chụp cũ)
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved !== null ? JSON.parse(saved) : initialValue
    } catch {
      // Kho hỏng / JSON hỏng / chế độ private -> quay về giá trị đầu, không làm trắng trang.
      return initialValue
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Hết quota hoặc bị chặn: bỏ qua, app vẫn chạy trong RAM.
    }
  }, [key, value])

  return [value, setValue]
}
