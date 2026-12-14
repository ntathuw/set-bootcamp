import { useEffect, useRef } from 'react'

// useRef = ngón tay chỉ vào một tấm bảng thật (input DOM).
// Gõ "/" ở bất kỳ đâu -> nhảy con trỏ vào ô tìm kiếm.
export function SearchBox({ value, onChange }) {
  const inputRef = useRef(null)

  useEffect(() => {
    function handleKeyDown(event) {
      const đangGõ =
        event.target.tagName === 'INPUT' ||
        event.target.tagName === 'TEXTAREA' ||
        event.target.isContentEditable

      if (event.key === '/' && !đangGõ) {
        event.preventDefault() // chặn dấu "/" rơi vào trang
        inputRef.current?.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    // Cleanup: mỗi lần "bật máy" phải có một lần "tắt máy" đi kèm (slide 30-32).
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div className="search-box">
      <input
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Tìm việc… (bấm phím /)"
        aria-label="Tìm việc"
      />
      <button type="button" className="ghost" onClick={() => inputRef.current?.focus()}>
        Tìm
      </button>
      <kbd>/</kbd>
    </div>
  )
}
