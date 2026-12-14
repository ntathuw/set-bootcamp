# bt-mongodb-exercise-3 — orders, customers, 3 aggregate báo cáo

Bài MongoDB cuối chuỗi. Ba collection `products`, `customers`, `orders` (items **nhúng** trong order), giữ kiến trúc 6 tầng của các bài trước.

- Database: `set_shop_ex3` (từ `.env`) · collections: `products`, `customers`, `orders`, `counters`
- Chạy: `npm install` → `cp .env.example .env` → `npm run db` → `npm run seed` → `npm start` → `node kiem-tra.js`

## Đối chiếu 6 mục bị chấm

| # | Mục | Làm ở đâu | Kiểm chứng |
|---|---|---|---|
| 1 | Order lưu **snapshot** `name` + `price` tại thời điểm mua | `repository.js` createOrder: đọc product rồi chép `name`, `price` vào item | Đổi giá/tên product trong DB sau khi mua → GET order vẫn ra giá cũ (5000, "Bút bi xanh") |
| 2 | Order lưu `customerId` + `$lookup` lấy info khách **mới nhất** | `data-source.js` findOrderWithCustomer (`$lookup` + `$unwind` + `$project`) | Đổi tên/phone customer → GET order thấy tên mới, còn giá trong items vẫn là giá lúc mua |
| 3 | Unique index cho **mã đơn** và **mã product** | `data-source.js:22-27`: `orders.code`, `products.code`, `customers.code` | POST trùng mã → 409 (không lộ `E11000`); `explain` thấy `code_1` unique |
| 4a | Aggregate ①: báo cáo từng đơn (tổng tiền + số product) | `reportPerOrder`: `$map` + `$multiply` + `$sum`, `productCount: {$size:'$items'}` | DH005 = 2 dòng hàng, 52.000đ; DH003 = 100.000đ |
| 4b | Aggregate ②: `$bucket` <50k / 50k–100k / >100k, **đơn đúng 100.000 vào nhóm GIỮA** | `reportBuckets`: boundaries `[0, 50000, 100001]` + `default: 'tren-100k'` | DH003 (đúng 100.000) nằm trong nhóm `50k-100k` |
| 4c | Aggregate ③: phân trang đơn + tổng số đơn | `GET /orders?page&limit` → `skip`/`limit` + `countDocuments` | `{data,page,limit,total,totalPages}`, total 5, totalPages 3 |
| 5 | Review sản phẩm | **optional — chưa làm**, ghi rõ trong ghi-chep | — |
| 6 | 3 collection, items nhúng trong order | `database.json` + `seed.js` | 5 product, 2 customer, 5 order |

Chi tiết vì sao biên bucket là `100001`: mặc định `$bucket` là `[lower, upper)` nên nếu để `100000` thì đơn đúng 100.000 sẽ rơi sang nhóm trên. Tiền VND là số nguyên, dùng `100001` cho nhóm giữa = 50.000…100.000 (đúng yêu cầu). Ghi chú này có trong code (`data-source.js`, hàm `reportBuckets`).

## API

| Method | Path | Ghi chú |
|---|---|---|
| GET | `/products` | danh sách sản phẩm |
| POST | `/products` | `code` unique → 409 nếu trùng |
| GET | `/customers` | danh sách khách |
| POST | `/customers` | id số tự tăng (counters) |
| POST | `/orders` | body `{ code, customerId, items:[{productCode, quantity}] }`. **Giá do server chốt từ product**, giá client gửi bị bỏ qua |
| GET | `/orders` | không `page` → mảng; có `page` → `{data,page,limit,total,totalPages}` |
| GET | `/orders/:code` | kèm `customer` lấy bằng `$lookup` |
| GET | `/orders/:code/explain` | `explain("executionStats")` chứng minh IXSCAN trên `code_1` |
| GET | `/reports/orders` | aggregate ① |
| GET | `/reports/order-buckets` | aggregate ② |

## Kết quả

`node kiem-tra.js` → **PASS 50, FAIL 0** (tự bật MongoDB riêng port 27318, chạy `seed.js` thật, tự đổi dữ liệu trong DB để chứng minh snapshot và `$lookup`).
Output phiên chạy thật: [`output-chay-that.txt`](./output-chay-that.txt) · nhật ký: [`ghi-chep.md`](./ghi-chep.md)
