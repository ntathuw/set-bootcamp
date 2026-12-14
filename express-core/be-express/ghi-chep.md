# ghi-chep.md — Express Core

Máy: Windows 11, Node v22.22.1, npm 10.9.4. MongoDB chạy bằng `npm run db` (`mongodb-memory-server`, dữ liệu bền trong `data-db/`).
Database dùng trong bài: `express-core` (khai trong `.env`, file này không commit).

---

## Bài 1 — Săn 5 bug Express

Chạy `node kiem-tra.js` trên code gốc: **PASS 9, FAIL 9**. Sửa theo đúng thứ tự lỗi hiện ra, mỗi bug một commit.

| # | Bước FAIL | Em đoán | Dừng ở file:dòng | Sửa ở file:dòng | Cũ -> mới |
|---|---|---|---|---|---|
| 1 | 2. `GET /products/count` trả 404 "Không có product này" | Route `/:id` khai báo trước nên nuốt luôn `/count`, `req.params.id` = `"count"` → tra ObjectId không ra | `server/routes/product-routes.js:8` | `server/routes/product-routes.js:21` | `get('/:id')` đứng trước `get('/count')` -> `get('/count')` đứng trước `get('/:id')` |
| 2 | 7–9 và 12–14: mọi POST/PATCH trả "Body phải là một object" | `express.json()` gắn **sau** router nên handler đọc `req.body` khi body chưa được parse → `undefined` | `server/app.js:15` | `server/app.js:15` | `app.use(express.json())` nằm sau 3 dòng `app.use('/...', ...Routes)` -> chuyển lên ngay sau dòng logger |
| 3 | 9. Body JSON hỏng trả 400 nhưng là **HTML** của Express, không phải JSON | `errorHandler` khai 3 tham số nên Express không nhận ra error middleware (Express nhận diện bằng `fn.length === 4`) → rơi vào handler mặc định | `server/middlewares/error-handler.js:5` | `server/middlewares/error-handler.js:5` | `function errorHandler(err, req, res)` -> `function errorHandler(err, req, res, next)` |
| 4 | 10. `DELETE` không token trả 401 nhưng sản phẩm **vẫn bị xoá** | `requireToken` gửi 401 mà quên `return` → vẫn chạy tiếp `next()` xuống controller | `server/middlewares/require-token.js:6` | `server/middlewares/require-token.js:6` | `res.status(401).json(...)` -> `return res.status(401).json(...)` |
| 5 | 15. `GET /orders/<id>` trả 404 "Không tìm thấy route" | Router đã mount ở `/orders` mà route lại khai `/orders/:id` → đường dẫn thật thành `/orders/orders/:id` | `server/routes/order-routes.js:10` | `server/routes/order-routes.js:10` | `router.get('/orders/:id', ...)` -> `router.get('/:id', ...)` |

Đúng như đề: bug chỉ nằm ở `app.js`, `routes/`, `middlewares/`; `controllers/`, `repositories/`, `data-sources/` không sửa dòng nào.

Kết quả:

```
PASS 18, FAIL 0.        node kiem-tra.js
Giống 16, khác 0.       node so-sanh.js   (Express :3000 vs Node thuần :3001)
```

---

## Bài 2 — Morgan, Multer, Static, CORS

### Lý thuyết

**1. `morgan('dev')` ghi log thế nào, khác gì `logRequest` tự viết?**
Định dạng `:method :url :status :response-time ms - :res[content-length]`, tô màu theo status (xanh < 400, vàng 3xx, đỏ 4xx/5xx). `logRequest` chỉ in `method + url`: không status, không thời gian, không dung lượng. Muốn thêm thì phải tự viết và dễ sai (ghi log sau khi response đã gửi thì không còn status để đọc).

**2. Vì sao `express.json()` phải đứng trước route, còn `express.static()` thì không bắt buộc?**
Middleware chạy theo thứ tự đăng ký, handler đọc `req.body` ngay khi tới nó, nên middleware parse JSON phải chạy xong trước. `express.static` không sửa request, nó chỉ trả file; nhưng nên đặt trước router để file tĩnh không bị route có tham số (kiểu `/:id`) nuốt mất.

**3. Multer không truyền `storage` thì file nằm ở đâu? Vì sao phải tự tạo `uploads/`?**
Mặc định là `MemoryStorage`: file nằm trong RAM ở `req.file.buffer`, **không** ghi ra đĩa, nên ảnh lớn sẽ ăn RAM. Khi dùng `diskStorage`, Multer **không** tự tạo thư mục `destination`; thiếu thư mục là lỗi `ENOENT`, nên phải `fs.mkdirSync(UPLOAD_DIR, { recursive: true })` trước.

**4. Vượt `limits.fileSize` thì Multer ném lỗi gì, ai bắt?**
`MulterError` với `code = 'LIMIT_FILE_SIZE'`, đẩy vào callback của middleware (tức `next(err)`). Không bắt thì nó rơi xuống error middleware cuối chuỗi và thường thành 500 — trong bài bắt ngay trong `uploadProductImage` và trả 400 JSON. Multer cũng tự xoá file đang ghi dở khi lỗi.

**5. `fileFilter` để làm gì, khác gì kiểm tra `mimetype` trong controller?**
`fileFilter` quyết định nhận/từ chối **trước khi** ghi file: sai định dạng thì dừng, không tốn đĩa, không phải dọn. Kiểm tra trong controller thì file đã nằm trên đĩa, phải `fs.rmSync` để dọn — dễ quên và dễ để lại rác.

**6. CORS khác gì "server chặn request"?**
CORS không chặn request: request vẫn tới server và vẫn chạy xong (có thể đã ghi DB). Server chỉ trả `Access-Control-Allow-Origin` để **trình duyệt** quyết định có cho JavaScript đọc response hay không. Quyền do server quyết vì server là chủ dữ liệu, trình duyệt chỉ thi hành. Hệ quả: CORS không bảo vệ endpoint khỏi bị gọi — muốn chặn thật thì phải kiểm tra origin/token ở server.

**7. Vì sao preflight `OPTIONS` phải trả 204 kèm `Allow-Methods`/`Allow-Headers`?**
Trước một request "không đơn giản" (POST JSON, header `Authorization`), trình duyệt hỏi trước bằng `OPTIONS` kèm `Access-Control-Request-Method/Headers`. Server trả lời bằng danh sách được phép; thiếu hoặc sai thì trình duyệt chặn luôn request thật. 204 = đã trả lời, không có body.

**8. `express.static` ở `/uploads` thì URL nào mở được ảnh, có cần token không?**
`GET /uploads/<tên file>` (ví dụ `http://localhost:3000/uploads/product-...png`). Không cần token vì `static` gắn ở app level, không đi qua `requireToken` — nên chỉ dùng cho file công khai; ảnh riêng tư phải phục vụ qua route có kiểm tra quyền.

### Nhật ký bài 2

| Việc | Kết quả |
|---|---|
| `npm install morgan multer cors` | thêm 16 packages |
| `morgan('dev')` thay `logRequest`, xoá `server/middlewares/log-request.js` | log thật: `GET /products 200 9.871 ms - 876`, `POST /products 201 18.438 ms - 65` |
| `cors` | Dùng `origin: [CORS_ORIGIN]` (**mảng**), không dùng chuỗi: với `origin: 'http://localhost:5173'` gói `cors` luôn gắn `Access-Control-Allow-Origin` cho mọi request, kể cả origin lạ → bước 8 của `kiem-tra-btvn.js` FAIL |
| Multer | `diskStorage` vào `server/uploads/`, `limits.fileSize = 1MB`, `fileFilter` kiểm cả mimetype và đuôi file |
| Thứ tự route upload | `requireToken` → `requireProduct` → multer → controller: kiểm tra product trước khi ghi file nên product không tồn tại thì `uploads/` không có file rác |
| `express.static` | `app.use('/uploads', express.static(UPLOAD_DIR))` |

Kết quả:

```
PASS 9, FAIL 0.         node kiem-tra-btvn.js
PASS 18, FAIL 0.        node kiem-tra.js   (chạy lại sau khi thêm morgan + cors + static)
```

---

## Chỗ còn kẹt / bài học

- `errorHandler` thiếu tham số thứ 4 là lỗi im lặng nhất: server vẫn trả 400, chỉ khác là HTML thay vì JSON — phải soi `Content-Type` mới thấy.
- `cors({ origin: 'http://localhost:5173' })` (chuỗi) và `cors({ origin: ['http://localhost:5173'] })` (mảng) cho kết quả khác nhau: chuỗi = luôn cho, mảng/hàm = so khớp thật.
- `.gitignore` đã bỏ `uploads/`, `data-db/`, `.env` nên repo không chứa ảnh upload, dữ liệu Mongo, hay chuỗi kết nối.
