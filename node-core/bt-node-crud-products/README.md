# bt-node-crud-products — CRUD products bằng Node.js thuần

Bài 1 của buổi Node.js: 5 route CRUD, **không Express, không thư viện ngoài** (chỉ `require('node:http')` và `require('node:url')`), dữ liệu là mảng in-memory.

## Chạy

```bash
node server.js              # mặc định http://localhost:3000
PORT=4000 node server.js    # đổi port (PowerShell: $env:PORT=4000; node server.js)
```

Không cần `npm install`: repo không có dependency nào.

## Tự chấm

```bash
node kiem-tra.js
```

Script tự viết (không phải của lớp), 37 bước: tự bật server ở port 3999, chấm xong tự tắt, không cần bật server trước.
Bản ghi lần chạy thật: [`output-chay-that.txt`](./output-chay-that.txt). Nhật ký làm bài: [`ghi-chep.md`](./ghi-chep.md).

## API contract

| Method | Path | Thành công | Lỗi |
|---|---|---|---|
| GET | `/products` | 200 + mảng JSON (`?limit=n` là điểm cộng) | 400 nếu `limit` không phải số nguyên dương |
| GET | `/products/:id` | 200 + product | 404 không có · 400 id không hợp lệ |
| POST | `/products` | 201 + product vừa tạo, id tự tăng | 400 body sai/thiếu field/JSON hỏng |
| PUT | `/products/:id` | 200 + product sau khi thay **toàn bộ** | 404 không có · 400 thiếu field |
| PATCH | `/products/:id` | 200 + product sau khi **merge** | 404 không có · 400 không có field nào để sửa |
| DELETE | `/products/:id` | 204, đã xoá | 404 không có (gọi lại lần 2 cũng 404) |

Product: `{ id: number, name: string, price: number }`. Mọi response lỗi đều là JSON `{ message }`.

## Những quyết định đáng ghi lại

- **id validate chặt**: `/^[1-9][0-9]*$/` rồi mới `Number()`. `Number(id)` một mình sẽ nhận `0x2`, `1e0`, `2.5`, `" 2"` — đúng các case bị trừ điểm.
- **id không cấp lại**: `nextId` là biến đếm riêng, không lấy `max(id) + 1`, nên xoá product rồi tạo lại không bị trùng id cũ.
- **PUT không tạo mới ngầm**: kiểm tra tồn tại rồi mới ghi; `PUT /products/9999` trả 404 và số product không đổi.
- **Thứ tự kiểm tra**: validate input (400) trước, kiểm tra tồn tại (404) sau. Ví dụ `PUT /products/9999` thiếu `price` → 400 chứ không phải 404.
- **PUT vs PATCH**: PUT bắt buộc đủ `name` + `price` (thay toàn bộ); PATCH chỉ cần ít nhất một field (merge).
- **Method sai** (ví dụ `DELETE /products`) → 405 kèm header `Allow`, không phải 404. Đề không nói tới; nếu anh Duy muốn 404 thì sửa 1 dòng ở `methodNotAllowed`.
- **Body quá 1MB** → 413 và ngắt kết nối để không phải đọc hết body. Đây là phần thêm, không nằm trong đề.
- **Dữ liệu in-memory**: restart server là quay về 2 product seed. Muốn bền thì phải ghi file — đó chính là phần mở rộng của bài 2.

## Cấu trúc

| File | Nội dung |
|---|---|
| `server.js` | Toàn bộ bài 1: 5 route, validate, đọc body, xử lý lỗi |
| `kiem-tra.js` | Script tự chấm 37 bước |
| `output-chay-that.txt` | Output một phiên chạy thật (curl + kiem-tra) |
| `ghi-chep.md` | Nhật ký: bước làm → lỗi gặp → cách sửa |
