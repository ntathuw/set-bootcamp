# bt-mongodb-exercise-1 — n-layer JSON → MongoDB

Chuyển API products từ `bt-node-nlayer` (dữ liệu trong memory/file JSON) sang **MongoDB**, **giữ nguyên contract CRUD**.
Chỉ tầng dữ liệu thay đổi: `data-source.js` + `repository.js`, cộng `server.js` (await connect trước listen) và `controller.js` (thêm async/await). `router.js`, `middleware.js` không sửa dòng nào.

- **Driver**: `mongodb` (driver chính thức của MongoDB) `^7.10.0`
- **Database**: `set_products` (khai trong `.env`, không hard-code)
- **Collection**: `products` (dữ liệu) + `counters` (bộ đếm id)

## Cài và chạy

```bash
npm install
cp .env.example .env          # MONGODB_URI + MONGODB_DB
npm run db                    # bật MongoDB thật ở 127.0.0.1:27017, dữ liệu trong data-db/
npm run seed                  # database.json (12 product) -> MongoDB
npm start                     # http://localhost:3000
node kiem-tra.js              # tự chấm 49 bước (tự bật MongoDB riêng, không cần server trước)
```

`.env` (không commit):

```
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=set_products
```

Nếu dùng Atlas: chỉ đổi `MONGODB_URI` thành `mongodb+srv://...`, không sửa code.

## Contract (không đổi một status code nào)

| Method | Path | Thành công | Lỗi |
|---|---|---|---|
| GET | `/products` | 200 + mảng (`?limit=n`) | 400 limit sai |
| GET | `/products/:id` | 200 | 404 · 400 id sai |
| POST | `/products` | 201 + product, id số tự tăng | 400 body sai |
| PUT | `/products/:id` | 200 thay toàn bộ | 404 · 400 |
| PATCH | `/products/:id` | 200 merge | 404 · 400 |
| DELETE | `/products/:id` | 204 | 404 (gọi lại lần 2 cũng 404) |

Product: `{ id: number, name: string, price: number }`. **Không có `_id` trong response** — `_id` là khoá nội bộ của Mongo, mọi query đều `projection: { _id: 0 }` (`data-source.js:12`).

## Đã sửa gì

| File | Thay đổi |
|---|---|
| `package.json` | thêm `mongodb` (dependency) và `mongodb-memory-server` (devDependency, chỉ để bật mongod ở máy) |
| `data-source.js` | viết lại: `MongoClient` + `connect()` / `getDb()` / `close()`, CRUD trên collection `products`, `counters` giữ bộ đếm id bằng `findOneAndUpdate` + `$inc` |
| `repository.js` | mọi hàm thành `async`, validate và luật id giữ nguyên |
| `controller.js` | thêm `async/await`, status code giữ nguyên |
| `server.js` | `await connect(config)` **trước** `server.listen()`; đóng kết nối khi SIGINT |
| `config.js` | đọc `.env` (không cần `dotenv`), thêm `mongoUri` / `mongoDb` |
| `seed.js`, `database.json` | chuyển dữ liệu seed vào Mongo, đặt lại `counters.seq` = id lớn nhất |
| `db.js` | bật mongod local cho dev (công cụ dev, không phải data-source) |
| `router.js`, `middleware.js`, `http-util.js` | **không sửa** |

## Ba điểm dễ mất điểm — xử lý ở đâu

| Bẫy | Cách chặn | Vị trí |
|---|---|---|
| Quên `await` ở controller → trả `{}` hoặc `Promise` | mọi hàm repository/data-source là `async`, controller `await` từng chỗ | `controller.js:10-34` |
| Dùng `_id` (ObjectId) thay id số | id số là field riêng, `_id` bị chiếu bỏ khi đọc | `data-source.js:12`, `data-source.js:25` |
| Quên `counters` → id nhảy/trùng sau restart | bộ đếm nằm trong collection `counters`, tăng atomic bằng `$inc` | `data-source.js:68-79` |
| `listen` trước `connect` → request đầu 500 | `await connect()` rồi mới `listen`, lỗi thì thoát với thông báo rõ | `server.js:25` |
| Hard-code port 27017 | URI lấy từ `.env` | `config.js:30` |

## Nộp kèm

- `output-chay-that.txt` — seed, CRUD thật, đọc thẳng document trong Mongo (thấy `_id` + `counters` + index), restart vẫn còn dữ liệu, kết quả 49/49.
- `ghi-chep.md` — bảng thay đổi theo file, bảng lỗi, số liệu chấm.
