# bt-node-nlayer — Bài 2: một request đi qua 6 tầng

Tách bài 1 (`bt-node-crud-products`) thành 6 tầng, **giữ nguyên API contract**, và đổi nguồn dữ liệu (memory ↔ file) bằng **một dòng cấu hình**.

```bash
node server.js                     # memory (mặc định)
DATA_SOURCE=file node server.js    # PowerShell: $env:DATA_SOURCE='file'; node server.js
API_TOKEN=demo-token node server.js  # bật kiểm token cho POST/PUT/PATCH/DELETE
node kiem-tra.js                   # tự chấm 90 bước, tự bật/tắt server
```

Không có dependency nào, không cần `npm install`.

## Đường đi của một request

```
server.js:21  http.createServer  →  runPipeline(stages, errorHandler)
   ↓
middleware.js:147 runPipeline — nối chuỗi bằng next(), next(err) nhảy thẳng tới errorHandler
   ↓
middleware.js:58  parseRequest   URL → req.pathname + req.query
middleware.js:71  matchRoute     → router.js:48 match()  →  chọn controller theo (method + path)
middleware.js:82  requireToken   chỉ kiểm khi config.apiToken có giá trị
middleware.js:93  parseBody      POST/PUT/PATCH → req.body = JSON đã parse
middleware.js:100 validateRequest id/limit: "3" → 3, "0x2" → 400
middleware.js:120 dispatch       → gọi controller
   ↓
controller.js:20  createProduct  đọc req, gọi repository, quyết định status 201 + body
   ↓
repository.js:37  create()       validate nghiệp vụ (name/price), cấp id, gọi data-source
   ↓
data-source.js:43 allocateId()    memory: biến đếm trong RAM
data-source.js:30 insert()        file:   data-source.js:109 + :95, ghi xuống data/products.json
```

Đường đi chi tiết kèm số dòng của đúng request `POST /products`: [`ghi-chep.md`](./ghi-chep.md).

## Trách nhiệm từng tầng

| Tầng | File | Được làm | KHÔNG được làm |
|---|---|---|---|
| 1. Server | `server.js` | `http.createServer`, nghe port, lắp ráp các tầng | hiểu route, validate, chạm dữ liệu |
| 2. Router | `router.js` | map `(method + path)` → controller, tách `:id` | parse JSON, biết repository, trả response |
| 3. Middleware | `middleware.js` | parse URL/body, kiểm token, validate tham số, 404, error handler cuối (4 tham số) | quyết định status nghiệp vụ, gọi repository |
| 4. Controller | `controller.js` | đọc `req`, gọi repository, chọn status + JSON trả về | đọc thẳng mảng dữ liệu, parse body |
| 5. Repository | `repository.js` | nghiệp vụ: validate `name`/`price`, cấp id, kiểm tồn tại | biết dữ liệu ở memory hay file, ghi response HTTP |
| 6. Data source | `data-source.js` | nơi duy nhất chạm dữ liệu: memory hoặc file JSON | validate nghiệp vụ, quyết định status |

Lắp ráp nằm ở `server.js:15-19`: mỗi tầng nhận tầng dưới qua **tham số truyền vào**, không file nào `require` chéo tầng khác. Vì vậy đổi data source chỉ là đổi tham số ở `config.js` — `controller`/`repository`/`router`/`middleware` không sửa một dòng.

## Contract (giống hệt bài 1)

| Method | Path | Thành công | Lỗi |
|---|---|---|---|
| GET | `/products` | 200 + mảng (`?limit=n`) | 400 limit sai |
| GET | `/products/:id` | 200 | 404 không có · 400 id sai |
| POST | `/products` | 201 + product, id tự tăng | 400 body sai · 401 nếu bật token |
| PUT | `/products/:id` | 200 thay toàn bộ | 404 · 400 |
| PATCH | `/products/:id` | 200 merge | 404 · 400 |
| DELETE | `/products/:id` | 204 | 404 (gọi lại lần 2 cũng 404) |

## Quyết định khi đề không nói rõ

1. **`requireToken` mặc định TẮT** (`config.apiToken` rỗng) để contract giống hệt bài 1. Set `API_TOKEN` là bật cho POST/PUT/PATCH/DELETE; GET vẫn công khai. Như vậy vừa có middleware token như đề yêu cầu, vừa không phá contract.
2. **Thứ tự pipeline: khớp route trước, đọc body sau.** Express hay làm ngược lại (`express.json()` trước router), nhưng như vậy `POST /khong-co` với body hỏng sẽ trả 400 thay vì 404, lệch contract bài 1. Muốn đổi: hoán vị 2 phần tử trong `middleware.js:140`.
3. **Validate chia 2 nơi**: middleware lo *hình thức* (id, limit, body có phải JSON object), repository lo *nghiệp vụ* (name không rỗng, price ≥ 0). File dữ liệu hỏng thì repository/data-source báo lỗi, không tự "sửa" dữ liệu.
4. `http-util.js` là tiện ích dùng chung (HttpError, sendJson), **không phải tầng thứ 7** — nên không vi phạm yêu cầu 6 tầng.
5. Model vẫn chỉ có `id`, `name`, `price`; field lạ trong body bị bỏ qua.

## Cấu trúc

| File | Vai trò |
|---|---|
| `server.js` | Tầng 1 + nơi lắp ráp |
| `config.js` | 1 dòng đổi nguồn dữ liệu (`dataSource`) |
| `router.js` | Tầng 2 |
| `middleware.js` | Tầng 3 + `runPipeline` |
| `controller.js` | Tầng 4 |
| `repository.js` | Tầng 5 |
| `data-source.js` | Tầng 6 (memory + file) |
| `http-util.js` | HttpError, sendJson, parsePositiveInt |
| `kiem-tra.js` | 90 bước: contract × 2 nguồn dữ liệu, restart, token, kiểm tra tĩnh |
| `output-chay-that.txt` | Output một phiên chạy thật |
| `ghi-chep.md` | Nhật ký + đường đi request + bằng chứng 2 data source |
