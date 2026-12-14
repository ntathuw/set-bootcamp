# be-express — Express Core (SET 2026)

Bài tập Express 5 trên nền một server bán văn phòng phẩm viết bằng Node thuần (`node-thuan/`), đã được chuyển sang Express (`server/`).

- **Bài 1**: `server/` bị gài 5 bug trong `app.js`, `routes/`, `middlewares/`. Sửa mỗi bug đúng 1 dòng cho tới khi `kiem-tra.js` báo PASS 18/18 và `so-sanh.js` báo Giống 16/16.
- **Bài 2**: tự tìm hiểu morgan, multer, express.static, cors — thay logger, thêm upload ảnh sản phẩm, phục vụ ảnh, giới hạn CORS cho `http://localhost:5173`. Chấm bằng `kiem-tra-btvn.js`.
- Nhật ký debug + trả lời lý thuyết: [`ghi-chep.md`](./ghi-chep.md).

## Cài đặt

```bash
npm install
cp .env.example .env     # sửa DB_NAME nếu cần
```

`.env` (đã nằm trong `.gitignore`, không commit):

```
MONGO_URL=mongodb://127.0.0.1:27017
DB_NAME=express-core
```

## Chạy

Mở 3 terminal:

```bash
npm run db                  # terminal 1: MongoDB thật ở 127.0.0.1:27017, dữ liệu trong data-db/
node server/server.js       # terminal 2: server Express, http://localhost:3000
node kiem-tra.js            # terminal 3: chấm bài 1 (18 bước)
```

Lần đầu `npm run db` phải tải mongod (~540MB trên Windows), các lần sau bật ngay.

So sánh Node thuần với Express (cần database đã có dữ liệu mẫu, chạy `kiem-tra.js` một lần là có):

```bash
PORT=3001 node node-thuan/server.js   # terminal 4 (PowerShell: $env:PORT=3001; node node-thuan/server.js)
node so-sanh.js                       # Giống 16/16 là đạt
```

Chấm bài 2 (server Express phải đang chạy ở port 3000):

```bash
node kiem-tra-btvn.js                 # 9 bước: upload, static, lỗi 400/401/404, CORS, preflight
```

## Cấu trúc

| Đường dẫn | Là gì |
|---|---|
| `server/` | Bản Express 5 — nơi làm bài 1 và bài 2 |
| `server/app.js` | Lắp middleware và route (thứ tự middleware là một phần của bài) |
| `server/routes/` | 3 router: products, orders, reports |
| `server/middlewares/` | `logRequest`, `requireToken`, `errorHandler`/`notFound` |
| `server/controllers/` | Kiểm tra input, ghép response. **Không có bug** |
| `server/repositories/` | Truy vấn MongoDB. **Không có bug** |
| `server/data-sources/` | Kết nối Mongo + tạo collection/index/validator. **Không có bug** |
| `node-thuan/` | Bản Node thuần tương đương, dùng làm chuẩn so sánh (`so-sanh.js`) |
| `kiem-tra.js` | Chấm bài 1: 18 bước, gồm cả soi thẳng vào DB |
| `kiem-tra-btvn.js` | Chấm bài 2: 9 bước upload/static/CORS |
| `so-sanh.js` | So status + body giữa 2 server, không so header |
| `du-lieu-mau.js` | 12 product, 3 customer, 6 đơn — seed lại trước mỗi bước kiểm tra |
| `db.js` | Bật MongoDB thật (mongodb-memory-server, lưu bền trong `data-db/`) |
| `demo-middleware.js` | 5 lỗi middleware kinh điển của Express 5, chạy độc lập không cần Mongo |

## Ghi chú

- Cả hai script kiểm tra đều ghi đè database bằng dữ liệu mẫu, nên cứ chạy lại thoải mái.
- `kiem-tra.js` chấp nhận token demo: `Authorization: Bearer demo-token`.
- Mã sản phẩm trong seed là ObjectId 24 ký tự dạng `000000000000000000000003`, không phải số.
