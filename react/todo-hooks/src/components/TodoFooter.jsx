// "Còn N việc" TÍNH RA từ todos, không cất vào state, không dùng useEffect.
// Tính được từ props/state thì luôn tính lúc render (slide 37-38).
export function TodoFooter({ remaining, doneCount, total }) {
  const allDone = total > 0 && remaining === 0

  return (
    <footer className="footer">
      <span className={allDone ? 'remaining all-done' : 'remaining'}>
        {allDone ? 'Xong hết rồi 🎉' : `Còn ${remaining} việc`}
      </span>
      <span className="muted small">
        {doneCount}/{total} việc đã xong
      </span>
    </footer>
  )
}
