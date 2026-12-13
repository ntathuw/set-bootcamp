# ghi-chep.md — bt-node-crud-products (Bài 1)

Máy: Windows 11, Node v22, git-bash. Không dùng thư viện ngoài: chỉ `node:http`, `node:url`.
Chấm bằng `node kiem-tra.js` — script tự viết, 37 bước, tự bật server ở port 3999 nên không đụng server đang dev.

## Tiến độ theo từng commit

| # | Việc làm | Kết quả `kiem-tra.js` |
|---|---|---|
| 1 | Scaffold: GET /products (+ `?limit=`), helper response/error | PASS 9, FAIL 23 |
| 2 | GET /products/:id + validate id chặt | PASS 16, FAIL 16 |
| 3 | POST /products + validate body + parse JSON an toàn | PASS 23, FAIL 9 |
| 4 | PUT (thay toàn bộ) + PATCH (merge) | PASS 29, FAIL 3 |
| 5 | DELETE + id đếm riêng (không cấp lại) | PASS 32, FAIL 0 |
| 6 | Thêm 5 bước biên: 405, dấu `/` cuối, body rỗng, body mảng, thứ tự 400/404 | PASS 37, FAIL 0 |

Số bước tăng dần là do tôi bổ sung test sau mỗi vòng, không phải sửa test cho khớp code — baseline 9 PASS là phần đúng sẵn (list, 404 route, vài case 404 tình cờ đúng vì route chưa tồn tại).

## Các chỗ hay mất điểm — chặn ở đâu

| Bẫy | Cách chặn | Vị trí |
|---|---|---|
| `Number(id)` nhận `0x2`, `1e0`, `2.5`, `" 2"` | Regex `/^[1-9][0-9]*$/` trước khi `Number()`, sai thì 400 | `server.js:52` (`parseId`) |
| Body JSON hỏng làm chết server | `JSON.parse` trong `try/catch`, lỗi thành `HttpError 400`, handler cuối trả JSON | `server.js:71` (`readBody`), `server.js:40` (`fail`) |
| Lỗi trả HTML thay vì JSON | Mọi response đi qua `sendJson` (Content-Type JSON), kể cả 400/404/405/500 | `server.js:19`, `server.js:209` |
| `name` rỗng / toàn khoảng trắng | `typeof === 'string'` + `trim() !== ''` | `server.js:116` |
| `price` là chuỗi `"1000"`, âm, `NaN` | `typeof number` + `Number.isFinite` + `>= 0` | `server.js:123` |
| id bị cấp lại sau DELETE | `nextId` là biến đếm riêng, không dùng `max(id)+1` | `server.js:15`, `server.js:200` |
| `PUT` tạo mới ngầm | `findIndex` trước, không có → 404, không ghi gì | `server.js:165` |
| `PUT` thiếu field (coi như PATCH) | PUT gọi cả `readName` + `readPrice`; PATCH mới cho phép thiếu | `server.js:165`, `server.js:179` |
| Request sai vẫn "ăn" mất một id | Validate xong mới `nextId += 1` | `server.js:150` |
| Float/âm/lạ trong `limit` | Regex số nguyên dương, sai → 400 | `server.js:132` |

## Lỗi gặp thật trong lúc làm (không phải bug code)

| Triệu chứng | Nguyên nhân | Cách xử lý |
|---|---|---|
| `node server.js` chạy nền in `stdin is not a tty` rồi thoát | Chạy node nền từ git-bash trên máy này không có tty | Bật bằng `Start-Process` của PowerShell, hoặc để `kiem-tra.js` tự `spawn` server con |
| `curl -d '{"name":"Thước kẻ"}'` trả về `Thu?c k?` | git-bash chuyển chuỗi UTF-8 qua `curl -d` bị mất encoding (lỗi của shell, không phải server) | Dùng tên ASCII khi quay output; dữ liệu tiếng Việt vẫn đúng khi gửi từ client khác |
| `curl -o /dev/null` trả exit code 23 | Windows: `-o /dev/null` không ghi được, HTTP vẫn 200 | Bỏ qua, chỉ là noise của công cụ |
| `DELETE` trả 204, curl in `HTTP 204\r\n` | 204 không có body nên không có `\n` cuối | Không phải lỗi |

## Quyết định khi đề không nói rõ

1. `DELETE` trả **204** (đề cho phép 200 hoặc 204).
2. Method sai trên path có thật → **405 + `Allow`**; path không có → **404**. Nếu giảng viên chấm 404 cho case này thì sửa `methodNotAllowed` thành `notFound`.
3. Thứ tự kiểm tra: **input (400) trước, tồn tại (404) sau**.
4. Body > 1MB → **413** và ngắt kết nối (phần thêm, không có trong đề).
5. Field lạ trong body bị bỏ qua, không lưu vào product: model chỉ có `id`, `name`, `price`.
