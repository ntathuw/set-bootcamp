# ghi-chep.md — bt-mongodb-exercise-2

Nối tiếp Ex1. Máy: Windows 11, Node v22, MongoDB 6.0.26.
Chấm: `node kiem-tra.js` — **72 bước**, tự bật MongoDB riêng (port 27218, `.tmp-db/`), tự chạy `seed.js`.

## Kết quả theo nhóm

| Nhóm | Số bước | Kết quả |
|---|---|---|
| Seed 18 product + index | 4 | PASS |
| Shape trả về (mảng cũ / object phân trang, ẩn `_id`, `deleted`) | 4 | PASS |
| Filter (giá, category, exclude, inStock, q) | 6 | PASS |
| Sort (price/name/stock, asc/desc) | 3 | PASS |
| Query sai → 400 | 11 | PASS |
| Phân trang (shape, trang cuối, vượt tổng, filter + page, không trùng trang) | 6 | PASS |
| Unique name 409 (không lộ E11000) | 2 | PASS |
| Soft delete + restore (kể cả tranh chấp tên) | 10 | PASS |
| Stock `$inc`, chặn trừ quá tồn, race 5 request | 9 | PASS |
| Contract cũ giữ nguyên | 8 | PASS |
| Explain: IXSCAN, không COLLSCAN, không sort trong RAM | 5 | PASS |
| **Tổng** | **72** | **PASS 72, FAIL 0** |

## Lỗi gặp thật khi làm (đều đã sửa)

| # | Triệu chứng | Nguyên nhân | Cách sửa |
|---|---|---|---|
| 1 | `POST /products/:id/restore` trả **400 "Body không được rỗng"** | middleware parse body cho mọi `POST`, mà restore không có body | router đánh dấu `noBody: true` cho route restore, middleware bỏ qua bước parse (`middleware.js:parseBody`) |
| 2 | `POST /products/1/restore` trả **500** | tên cũ "Bút bi xanh" đã được một product mới dùng sau khi xoá mềm → unique index ném E11000, chưa được dịch | `data-source.restore` bắt E11000 → `HttpError 409 "name đã được product khác dùng, không thể khôi phục"` |
| 3 | Test `category=but,giay` báo sai số | tôi đếm sai trong test (but 4 + giay 2 = 6, không phải 7) | sửa kỳ vọng trong `kiem-tra.js` |
| 4 | Response lộ `deleted: false` | projection chỉ ẩn `_id` | tách `PUBLIC_VIEW` (ẩn `_id`, `deleted`, `deletedAt`) và `INTERNAL_VIEW` (chỉ ẩn `_id`, dùng cho restore) |

## Quyết định khi đề không nói rõ

1. **`inStock=false`** → `stock <= 0` (đề chỉ nói `true`); giá trị khác `true|false` → 400.
2. **`excludeCategory`**: 1 giá trị dùng `$ne` đúng như đề; nhiều giá trị dùng `$nin`.
3. **Không có `page`** → trả mảng (giữ tương thích client cũ); có `page` mà thiếu `limit` → mặc định 10.
4. **restore** khi sản phẩm chưa bị xoá → **409** (không idempotent), để client biết mình vừa gọi sai trạng thái.
5. **`change = 0`** → 400: đổi tồn 0 là request vô nghĩa, dễ che lỗi client.
6. **`category` mặc định `'khac'`**, `cost`/`stock` mặc định 0 nếu body không gửi.
7. Field `deleted`/`deletedAt`/`_id` **không** trả ra API.

## Việc chưa làm (sang bài sau)

- Orders + customers + 3 aggregate báo cáo (`$lookup`, `$bucket` biên 50k/100k, phân trang đơn) — bài MongoDB tiếp theo, 6 mục bị chấm.
- Chưa có `$jsonSchema` validator và transaction (đề buổi sau nói là phần học thêm, không chấm).
- Chưa chạy trên Atlas: mới chạy mongod local; đổi `MONGODB_URI` là xong.
- Review sản phẩm (optional): chưa làm.
