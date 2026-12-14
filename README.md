# SET Bootcamp 2026 — bài tập

Một repo cho toàn bộ bài tập. Mỗi bài một thư mục riêng, giữ nguyên lịch sử commit gốc của bài đó.

| Track | Bài | Kết quả chấm | Cách kiểm tra |
|---|---|---|---|
| `react/` | `todo-hooks` — Todo List với useReducer, useLocalStorage, useRef, Context | `npm run build` PASS | `npm install && npm run build` |
| `react/` | `describing-the-ui` — 19 challenge react.dev (7 chương đầu) | `npm run build` PASS | `npm install && npm run build` |
| `express-core/` | `be-express` — săn 5 bug Express 5 + morgan/multer/cors | 18/18 · 9/9 · so sánh 16/16 | `npm run db` rồi `node kiem-tra.js`, `node kiem-tra-btvn.js` |
| `node-core/` | `bt-node-crud-products` — CRUD bằng Node thuần (Day 30) | **PASS 37, FAIL 0** | `node kiem-tra.js` |
| `node-core/` | `bt-node-nlayer` — tách 6 tầng, đổi nguồn dữ liệu 1 dòng (Day 31) | **PASS 90, FAIL 0** | `node kiem-tra.js` |
| `mongodb/` | `bt-mongodb-exercise-1` — n-layer JSON sang MongoDB | **PASS 49, FAIL 0** | `npm run db`, `npm run seed`, `node kiem-tra.js` |
| `mongodb/` | `bt-mongodb-exercise-2` — filter, phân trang, soft delete, stock, index | **PASS 72, FAIL 0** | như trên |
| `mongodb/` | `bt-mongodb-exercise-3` — orders, customers, 3 aggregate | **PASS 50, FAIL 0** | như trên |

Chưa có: `bt-tach-tang-2110` (bài làm theo cặp — cần repo bạn cặp và starter của lớp cho bài 3/4).

## Mỗi thư mục có gì

- `README.md` — cách chạy, contract API, quyết định khi đề không nói rõ
- `ghi-chep.md` — nhật ký: bước làm → lỗi gặp → cách sửa, kết quả từng vòng
- `output-chay-that.txt` — output một phiên chạy thật (không chép tay)
- `kiem-tra.js` — script tự chấm, tự bật server/Mongo riêng nên chạy lại được bất cứ lúc nào

## Lưu ý

- Không commit `.env`, `node_modules/`, `data-db/`, `dist/`; mỗi bài có `.env.example`.
- Các script chấm tự dùng port riêng (3999, 3011–3013, 27118, 27218, 27318) nên không đụng nhau.
- MongoDB chạy local bằng `npm run db` (mongodb-memory-server, dữ liệu bền trong `data-db/`); đổi `MONGODB_URI` là dùng được Atlas.
