# todo-hooks — Todo List lên đời với Hooks

Bài làm cho đề `../HOMEWORKS/REACT-HOOKS.MD` (slide 61/62 của `bai-react-hooks.pdf`).
React 19 + Vite, JavaScript thuần, không thư viện state ngoài.

## Chạy

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 7 test cho reducer (4 action + 2 luật pure + 1 action lạ)
npm run build
```

## Bản đồ đề bài → file

| Yêu cầu đề | File | Ghi chú |
|---|---|---|
| 1. `useReducer` với `added` / `toggled` / `deleted`, reducer pure | `src/reducer/todosReducer.js`, nối vào app ở `src/hooks/useTodos.js` | Có thêm action thứ 4 `cleared-completed` cho nút "Xóa việc đã xong" |
| 2. Custom hook `useLocalStorage(key, initialValue)`, F5 giữ danh sách **và** bộ lọc | `src/hooks/useLocalStorage.js` | Danh sách: key `todos`; bộ lọc: key `todo-filter` |
| 3. Bộ lọc Tất cả / Chưa xong / Đã xong | `src/components/FilterBar.jsx` + phần lọc trong `src/App.jsx` | Lọc là **dẫn xuất** khi render, không có state `filteredTodos` |
| 4. Ô tìm kiếm + nút "Tìm" focus bằng `useRef` | `src/components/SearchBox.jsx` | Ref chỉ vào input DOM thật; `AddInput` cũng dùng ref để focus lại sau khi thêm |
| 5. "Còn N việc" tính ra, không state, không effect | `src/components/TodoFooter.jsx` + `App.jsx` | Một dòng: `todos.filter((t) => !t.checked).length` |
| 6. Điểm cộng: xóa việc đã xong / phím `/` có cleanup / Context cho `dispatch` | `FilterBar.jsx`, `SearchBox.jsx`, `src/context/TodosContext.jsx` | Listener `keydown` gắn trong `useEffect` và gỡ trong cleanup |

## Cấu trúc

```
todo-hooks/
├── index.html
├── vite.config.js
├── package.json
└── src/
    ├── main.jsx                  # StrictMode + TodosProvider
    ├── App.jsx                   # bộ lọc, tìm kiếm, dẫn xuất danh sách hiển thị
    ├── index.css
    ├── data/initialTodos.js      # dữ liệu mồi (id cố định, không randomUUID)
    ├── reducer/todosReducer.js   # thủ quỹ: pure, 4 action
    ├── reducer/todosReducer.test.js
    ├── hooks/useLocalStorage.js  # đọc 1 lần, ghi sau mỗi lần đổi
    ├── hooks/useTodos.js         # ghép useLocalStorage + reducer
    ├── context/TodosContext.jsx  # loa phát thanh: { todos, dispatch }
    └── components/
        ├── Header.jsx
        ├── AddInput.jsx          # kiểm tra dữ liệu + sinh id ở đây
        ├── SearchBox.jsx         # useRef + phím "/" + cleanup
        ├── FilterBar.jsx         # 3 chip lọc + xóa việc đã xong
        ├── TodoList.jsx          # map + key, empty state theo bộ lọc
        ├── TodoItem.jsx          # checkbox + xóa, dispatch lấy từ Context
        └── TodoFooter.jsx        # "Còn N việc"
```

## Ba quyết định thiết kế (và vì sao)

**1. `useLocalStorage` là tầng lưu, `todosReducer` là tầng luật — không có state thứ hai.**
Cách dễ sai là `useReducer(todosReducer, [], loadTodos)` rồi `useEffect` ghi kho riêng: đúng nhưng
lặp lại logic đọc/ghi ở hai nơi. Ở đây `useTodos` lấy `setTodos` từ `useLocalStorage` rồi bọc lại
thành `dispatch`:

```js
const [todos, setTodos] = useLocalStorage('todos', initialTodos)
const dispatch = useCallback((action) => setTodos((prev) => todosReducer(prev, action)), [setTodos])
```

Nhờ `setTodos` nhận callback, `dispatch` luôn đọc danh sách mới nhất, không cần đưa `todos`
vào dependency. Một nguồn sự thật duy nhất: mất dữ liệu khi F5 là không thể, vì mọi thay đổi
đều đi qua đúng một đường ghi.

**2. Kiểm tra dữ liệu ở chỗ nhận, không ở thủ quỹ.**
`AddInput` trim, chặn chuỗi rỗng, sinh `crypto.randomUUID()` rồi mới `dispatch({ type: 'added', id, label })`.
Reducer không biết gì về ngẫu nhiên, thời gian, localStorage — nên test được bằng `Object.freeze`.

**3. Không dùng `useMemo`.**
Danh sách vài chục phần tử, chưa đo thấy chậm. Mỗi `useMemo` thêm một mảng dependency phải đúng —
tối ưu sai chỗ còn tốn hơn không tối ưu (slide 48-49).

## Ba câu tự hỏi trong đề

**1. Vì sao `crypto.randomUUID()` không nằm trong reducer?**
Reducer phải pure: cùng `(todos, action)` luôn ra cùng kết quả. `randomUUID()` sinh giá trị khác nhau
mỗi lần gọi, nên hai lần chạy cùng một phiếu sẽ ra hai danh sách khác nhau. StrictMode ở dev cố ý gọi
reducer hai lần để bắt lỗi này — id sẽ khác nhau, và nếu bạn dựa vào id để tìm phần tử thì rất khó lần.
Cách đúng: sinh id trong event handler, đưa id vào action như **dữ liệu**.

**2. Cất "Còn N việc" vào state thì mỗi lần tick render mấy lần?**
Nếu cập nhật trong `useEffect` (cách nhiều bạn viết): render #1 với `todos` mới nhưng số **cũ** →
commit → effect chạy → `setRemaining` → render #2. Tức **2 lượt render** mỗi cú tick, và người dùng
thấy số cũ nháy một nhịp. Nếu cập nhật ngay trong event handler cùng lúc với `todos` thì React gom
(batch) lại còn 1 lượt — nhưng vẫn phải giữ hai nguồn sự thật, nên mọi đường cập nhật khác (xóa,
xóa việc đã xong, nạp từ localStorage) đều phải nhớ cập nhật số, quên một chỗ là sai âm thầm.
Tính lúc render: 0 state thừa, 0 effect, luôn khớp.

**3. Hai component cùng gọi `useLocalStorage('todos')` có chung state không?**
Không. Mỗi lần gọi hook là một `useState` riêng, gắn với vị trí của component đó trong cây — state
là **cục bộ**, không phải biến toàn cục. Chung `key` chỉ chung cái kho trên đĩa; trong RAM là hai bản
sao. Sửa bản này không render bản kia, và lần ghi sau cùng sẽ đè lên lần trước (mất dữ liệu).
Muốn chia sẻ: nâng state lên component cha rồi truyền xuống, hoặc đặt trong Context — đúng như
`TodosProvider` đang làm. (Cách nữa: nghe sự kiện `storage` của `window`, nhưng đó là đồng bộ giữa
các tab, không phải giữa các component.)

## Checklist nghiệm thu

- [x] `npm test` — 7/7 pass (4 action, purity với `Object.freeze`, action lạ ném lỗi)
- [x] `npm run build` — build thành công
- [x] Không có chữ `localStorage` trong `App.jsx`
- [x] Mọi `.map` đều có `key={todo.id}` (không dùng index)
- [x] Không có hook nào nằm trong `if` / vòng lặp / sau `return` sớm
- [x] Không có `useEffect` nào để tính "Còn N việc"

## Đã kiểm tra bằng tay

1. Thêm "Kiểm kê tủ đông" → xuất hiện cuối danh sách, ô nhập trắng, con trỏ vẫn trong ô.
2. Tick 1 việc → "Còn 2 việc" → F5 → vẫn 2 việc, việc vừa tick vẫn tick.
3. Chuyển bộ lọc sang "Đã xong" → F5 → vẫn ở "Đã xong".
4. Bấm phím `/` khi đang ở ngoài ô nhập → con trỏ nhảy vào ô tìm kiếm.
5. Gõ "giá" → còn đúng các việc chứa "giá"; xóa từ khóa → danh sách trở lại theo bộ lọc.
6. Bấm "Xóa việc đã xong (2)" → chỉ còn việc chưa xong; nút tự disable khi không còn gì để xóa.
7. Kiểm tra `localStorage`: hai key `todos` và `todo-filter`, giá trị là JSON hợp lệ.
