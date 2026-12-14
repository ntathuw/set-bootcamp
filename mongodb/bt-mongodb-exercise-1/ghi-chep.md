# ghi-chep.md — bt-mongodb-exercise-1

Máy: Windows 11, Node v22, MongoDB 6.0.26 (bật bằng `npm run db`).
Chấm bằng `node kiem-tra.js` — script tự viết, **49 bước**, tự bật một MongoDB riêng ở port 27118 (data trong `.tmp-db/`) nên không đụng database đang dev.

## Kết quả

| Nhóm | Số bước | Kết quả |
|---|---|---|
| Contract CRUD (giống hệt bản JSON) | 35 | PASS hết |
| Phần MongoDB (_id ẩn, id số, counters, restart) | 6 | PASS hết |
| Seed `database.json` → Mongo | 5 | PASS hết |
| Connect trước listen | 3 | PASS hết |
| **Tổng** | **49** | **PASS 49, FAIL 0** |

## Đã sửa file nào

| File | Việc | Dòng đáng chú ý |
|---|---|---|
| `data-source.js` | `MongoClient`, `connect/getDb/close`, CRUD trên `products`, bộ đếm trong `counters` | `:17` connect, `:12` chiếu bỏ `_id`, `:25` unique index `id_1`, `:68-79` allocateId |
| `repository.js` | async hoá toàn bộ, giữ validate + luật id | `create/replace/patch/remove` |
| `controller.js` | async/await, status không đổi | `:10-34` |
| `server.js` | `await connect()` trước `listen`, SIGINT đóng kết nối | `:25` |
| `config.js` | đọc `.env` bằng tay (không cần `dotenv`), `mongoUri` / `mongoDb` | `:30` |
| `seed.js` + `database.json` | 12 product vào Mongo, đặt `counters.seq` = max id | `seed.js:44-50` |
| `db.js` | bật mongod local cho dev | — |
| `router.js`, `middleware.js`, `http-util.js` | **không sửa** | — |

## Bảng lỗi (đề cảnh báo) — chặn thế nào và kiểm chứng ra sao

| Bẫy | Triệu chứng nếu sai | Cách chặn | Bước test chứng minh |
|---|---|---|---|
| Quên `await` | API trả `{}`, mảng rỗng, hoặc `"{}"`; PATCH không lưu | Repository + data-source async, controller `await` từng lời gọi | Toàn bộ nhóm contract |
| Dùng `ObjectId` thay id số | URL `/products/65f...` thay vì `/products/1`, không so sánh được với id cũ | `id` là field số riêng, có unique index; `_id` bị chiếu bỏ | "API trả id dạng số" + "API không trả `_id`" |
| Quên `counters` | Sau restart, id quay về `max(id)+1` → tái sử dụng id đã xoá | `counters.findOneAndUpdate + $inc`, ghi ngay khi cấp | "Restart: id tiếp tục, không cấp lại", "id không cấp lại sau DELETE" |
| `listen` trước `connect` | Request đầu tiên 500 vì `getDb()` ném lỗi | `await connect()` rồi mới `listen`, catch → `process.exit(1)` | 3 bước nhóm 4 (server thoát, port không mở, log rõ) |
| Hard-code port 27017 | Đổi máy/Atlas là phải sửa code | `MONGODB_URI` từ `.env` | Chạy được với URI của MongoDB test ở port 27118 |

## Quyết định

1. `_id` của Mongo **không** được trả ra API: mọi lệnh đọc dùng `projection: { _id: 0 }`. Nhờ vậy contract giữ nguyên `id` số.
2. Đọc danh sách có `sort({ id: 1 })` để kết quả ổn định giữa các lần gọi (Mongo không bảo đảm thứ tự tự nhiên).
3. `data-db/` và `.env` không commit; `db.js` chỉ để dev, không phải một tầng của app.
4. `seed.js` xoá sạch `products` rồi nạp lại và **đặt lại `counters.seq = max(id)`** — nếu không, id mới sẽ đâm vào id vừa seed.
5. Chưa thêm `$jsonSchema` validator, `status`, soft delete, filter, pagination — đó là phạm vi exercise 2, không làm trước.

## Việc chưa làm (sang bài sau)

- Filter/pagination/soft delete/stock/unique name/index explain → `bt-mongodb-exercise-2`.
- Orders + customers + 3 aggregate báo cáo → bài MongoDB tiếp theo (6 mục bị chấm).
- Chưa chạy trên Atlas (mới chạy mongod local).
