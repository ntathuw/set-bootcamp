export const FILTERS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'active', label: 'Chưa xong' },
  { value: 'done', label: 'Đã xong' },
]

export function FilterBar({ filter, onChange, doneCount, onClearCompleted }) {
  return (
    <div className="filter-bar">
      <div className="segmented" role="group" aria-label="Lọc danh sách">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            className={filter === item.value ? 'chip active' : 'chip'}
            aria-pressed={filter === item.value}
            onClick={() => onChange(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        className="ghost danger"
        onClick={onClearCompleted}
        disabled={doneCount === 0}
        title={doneCount === 0 ? 'Chưa có việc nào đã xong' : `Xóa ${doneCount} việc đã xong`}
      >
        Xóa việc đã xong{doneCount > 0 ? ` (${doneCount})` : ''}
      </button>
    </div>
  )
}
