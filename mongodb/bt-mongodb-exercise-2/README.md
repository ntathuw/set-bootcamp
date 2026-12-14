# bt-mongodb-exercise-2 — filter, phân trang, soft delete, stock, unique name, index

Nối tiếp `bt-mongodb-exercise-1` (n-layer → MongoDB). Vẫn 6 tầng, vẫn CRUD products; thêm 3 field `cost`, `stock`, `category` và toàn bộ phần truy vấn của buổi Day 33.

- **Database**: `set_products_ex2` (đọc từ `.env`)
- **Collection**: `products` + `counters`
- **Chạy**: `npm install` → `cp .env.example .env` → `npm run db` → `npm run seed` → `npm start` → `node kiem-tra.js`

## Contract

| Method | Path | Ghi chú |
|---|---|---|
| GET | `/products` | **Không có `page`** → trả **mảng** (giữ tương thích client cũ). Có `page` → `{ data, page, limit, total, totalPages }` |
| GET | `/products/:id` | 404 nếu không có hoặc đã xoá mềm |
| GET | `/products/explain` | trả `explain("executionStats")` để chứng minh IXSCAN |
| POST | `/products` | 201; trùng name → **409** (không lộ `E11000`) |
| PUT | `/products/:id` | thay toàn bộ, bắt buộc `name` + `price` |
| PATCH | `/products/:id` | merge; ít nhất 1 field |
| DELETE | `/products/:id` | **soft delete**: `deleted: true` + `deletedAt`, trả 204 |
| POST | `/products/:id/restore` | khôi phục; chưa bị xoá → 409; không có → 404 |
| PATCH | `/products/:id/stock` | body `{ change: -3 }`, `$inc` atomic; trừ quá tồn → 409 |

### Query của GET /products

| Tham số | Ý nghĩa | Cách làm |
|---|---|---|
| `minPrice`, `maxPrice` | khoảng giá | `$gte` / `$lte` |
| `category=ao,giay` | nhiều category | `$in` |
| `excludeCategory=but` | loại trừ | 1 giá trị → `$ne`, nhiều giá trị → `$nin` |
| `inStock=true` | còn hàng | `stock: { $gt: 0 }` (`false` → `stock <= 0`) |
| `q=bút` | tìm theo tên, không phân biệt hoa thường | `$regex` + `$options: 'i'`, ký tự đặc biệt được escape |
| `sort=price\|name\|stock\|id` + `order=asc\|desc` | sắp xếp | whitelist, sai → 400 |
| `page`, `limit` | phân trang | `page >= 1`, `limit` 1..100, mặc định limit 10 |

Mọi query đọc đều gắn `deleted: { $ne: true }` (`data-source.js:17`), nên product đã xoá mềm không bao giờ lọt ra API.

## Index và bằng chứng IXSCAN

`data-source.js:30-40` tạo:

| Index | Dùng cho |
|---|---|
| `{ id: 1 }` unique | khoá chính số, chống trùng |
| `{ name: 1 }` unique, partial `deleted: false` | tên duy nhất trong các product **chưa xoá** → xoá rồi được dùng lại tên |
| `{ price: 1 }`, `{ stock: 1 }`, `{ category: 1 }` | filter + sort |
| `{ deleted: 1, id: 1 }` | list mặc định |

Bằng chứng thật (`output-chay-that.txt` mục 7):

```
winningPlan: FETCH -> IXSCAN(price_1) indexBounds {"price":["[10000, inf.0]"]}
COLLSCAN: false
executionStats: nReturned 9, keysExamined 9, docsExamined 9
```

## Ba chỗ dễ sai và cách chặn

| Bẫy | Cách chặn |
|---|---|
| Trừ tồn bị race (2 request cùng đọc `stock` rồi cùng ghi) | điều kiện `stock: { $gte: -change }` nằm **trong filter của `updateOne`**, không đọc-rồi-ghi. Test bắn 5 request đồng thời trên tồn 1 → đúng 1 thắng |
| Xoá mềm nhưng lộ dữ liệu | mọi truy vấn đọc gắn `deleted: {$ne: true}`; API còn ẩn cả field `deleted`/`deletedAt` |
| Trùng tên sau khi xoá / restore tranh chấp tên | unique index chỉ trên product chưa xoá; restore bị trùng → 409 có thông báo, không phải 500 |

## Kết quả

`node kiem-tra.js` → **PASS 72, FAIL 0** (tự bật MongoDB riêng ở port 27218, chạy `seed.js` thật, không đụng database dev).
Chi tiết: [`ghi-chep.md`](./ghi-chep.md) · output: [`output-chay-that.txt`](./output-chay-that.txt)
