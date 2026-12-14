# ghi-chep.md — bt-node-nlayer (Bài 2)

Máy: Windows 11, Node v22, git-bash. Không dependency.
Chấm bằng `node kiem-tra.js` — script tự viết, 90 bước, tự bật/tắt 3 server (memory :3011, file :3012, token :3013).

## Tiến độ

| Bước | Kết quả |
|---|---|
| Viết đủ 6 tầng, chạy contract trên nguồn **memory** | 37/37 PASS (giống hệt bài 1) |
| Chạy cùng contract trên nguồn **file** | Crash: `ReferenceError: Cannot access 'data' before initialization` |
| Sửa TDZ ở `createFileDataSource` | 74/74 PASS cho cả 2 nguồn |
| Restart server trên cùng file dữ liệu | Dữ liệu còn, bộ đếm id tiếp tục |
| Bật `API_TOKEN` chạy lại | 401/201 đúng, GET vẫn 200 |
| Kiểm tra tĩnh "không nhảy tầng" (9 điều) | PASS |
| **Tổng** | **PASS 90, FAIL 0** |

## Đường đi của 1 request POST /products (file:dòng thật)

| # | Xảy ra gì | Ở đâu |
|---|---|---|
| 1 | Tạo server HTTP, mỗi request vào pipeline | `server.js:21` → `server.js:22` |
| 2 | Nối chuỗi middleware: `next()` = đi tiếp, `next(err)` = nhảy thẳng error handler | `middleware.js:147` |
| 3 | Parse URL → `req.pathname`, `req.query` | `middleware.js:58` |
| 4 | Khớp route: `POST /products` | `middleware.js:71` → `router.js:48` → route khai ở `router.js:7` |
| 5 | Lấy handler từ bảng controller | `router.js:62` (`controllers[route.action]`) |
| 6 | Kiểm token (bỏ qua khi `config.apiToken` rỗng) | `middleware.js:82` |
| 7 | Đọc body, parse JSON → `req.body` | `middleware.js:93` → `middleware.js:13` |
| 8 | Validate tham số: request này không có `:id`, không có `limit` | `middleware.js:100` |
| 9 | Gọi controller | `middleware.js:120` → `controller.js:20` |
| 10 | Controller gọi repository, không tự đụng dữ liệu | `controller.js:21` |
| 11 | Validate nghiệp vụ `name` / `price` | `repository.js:37` → `repository.js:8`, `repository.js:15` |
| 12 | Cấp id (không cấp lại sau DELETE) | `repository.js:42` → memory `data-source.js:43`, file `data-source.js:109` |
| 13 | Ghi dữ liệu | `repository.js:43` → memory `data-source.js:30`, file `data-source.js:95` |
| 14 | Controller trả 201 + JSON | `controller.js:22` → `http-util.js:14` (`sendJson`) |

Đường lỗi: bất kỳ tầng nào `throw new HttpError(status, message)` → `runPipeline` bắt → `errorHandler(err, req, res, next)` (`middleware.js:126`), 4 tham số, đặt ở cuối chuỗi, luôn trả JSON.

## Bằng chứng đổi nguồn dữ liệu bằng 1 dòng

`config.js:11` — `dataSource: process.env.DATA_SOURCE === 'file' ? 'file' : 'memory'`.

| Nguồn | Bật bằng | Dữ liệu sống ở đâu | Sau restart |
|---|---|---|---|
| memory | `node server.js` | mảng trong RAM, seed 2 product | mất hết, quay về seed |
| file | `DATA_SOURCE=file node server.js` | `data/products.json` (ghi qua file tạm rồi rename) | còn nguyên, `nextId` tiếp tục |

Cùng một bộ test chạy nguyên si trên cả 2 nguồn (74 bước) — đó là bằng chứng "không tầng nào phía trên phải sửa".

## Lỗi gặp thật

| # | Triệu chứng | Nguyên nhân | Cách sửa |
|---|---|---|---|
| 1 | Server file không lên: `ReferenceError: Cannot access 'data' before initialization` | `let data = read()` — lần đầu `read()` gọi `write()`, mà `write()` gán `data` ⇒ chạm biến đang ở trạng thái TDZ | Khai báo `let data;` rồi `data = read();` (`data-source.js:57-58`) |
| 2 | (Phát hiện lúc viết, chưa kịp sai) `DELETE /products/:id` trả 400 "Body không được rỗng" | Nếu cho `DELETE` vào danh sách method phải parse body | Tách 2 hằng số: `METHODS_WITH_BODY` (POST/PUT/PATCH) và `METHODS_WITH_TOKEN` (thêm DELETE) — `middleware.js:9-10` |
| 3 | `node server.js` chạy nền từ git-bash in `stdin is not a tty` rồi thoát | Chạy node nền không có tty trên máy này | Bật bằng `Start-Process` của PowerShell, hoặc để `kiem-tra.js` tự `spawn` |
| 4 | Test file ghi id trùng sau restart | `nextId` chỉ nằm trong RAM | File lưu `{ nextId, products }`, `allocateId()` ghi `nextId` xuống ngay khi cấp (`data-source.js:109`) |

## Quyết định khi đề không nói rõ

1. `requireToken` **mặc định tắt** (`config.apiToken` rỗng) để contract giống hệt bài 1; set `API_TOKEN` là bật cho method ghi, GET vẫn công khai.
2. Pipeline: **khớp route trước, parse body sau** → path sai luôn 404 (giống bài 1). Express làm ngược (parse trước), khi đó `POST /khong-co` với body hỏng sẽ thành 400. Đổi lại chỉ cần hoán vị `middleware.js:140`.
3. Validate chia 2 tầng: middleware = hình thức (id, limit, JSON object), repository = nghiệp vụ (name/price).
4. `http-util.js` là tiện ích, không tính là tầng thứ 7.
5. `DELETE` trả 204 như bài 1; `405 + Allow` cho method sai (bài 1 cũng vậy).
