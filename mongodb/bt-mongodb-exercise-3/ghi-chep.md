# ghi-chep.md — bt-mongodb-exercise-3

Nối tiếp Ex1 → Ex2. Máy: Windows 11, Node v22, MongoDB 6.0.26.
Chấm: `node kiem-tra.js` — **50 bước**, tự bật MongoDB riêng (port 27318), chạy `seed.js` thật.

## Kết quả theo nhóm

| Nhóm | Số bước | Kết quả |
|---|---|---|
| 3 collection + seed + unique index mã | 8 | PASS |
| Danh sách đơn, chi tiết đơn | 3 | PASS |
| Snapshot name + price (đổi giá product sau khi mua) | 2 | PASS |
| `$lookup` thông tin khách mới nhất | 3 | PASS |
| Aggregate ① báo cáo từng đơn | 6 | PASS |
| Aggregate ② `$bucket` 3 nhóm, 100.000 ở nhóm giữa | 6 | PASS |
| Aggregate ③ phân trang + tổng số đơn | 7 | PASS |
| Tạo đơn: server tự chốt giá | 3 | PASS |
| Unique mã đơn / mã product → 409 | 3 | PASS |
| Validate tạo đơn | 8 | PASS |
| Index mã đơn: IXSCAN | 3 | PASS |
| **Tổng** | **50** | **PASS 50, FAIL 0** |

## Lỗi gặp thật

| # | Triệu chứng | Nguyên nhân | Cách sửa |
|---|---|---|---|
| 1 | Test báo sai tổng doanh thu (kỳ vọng 362000, thực tế 360000) | tôi cộng nhẩm sai trong test (10.000 + 48.000 + 100.000 + 150.000 + 52.000 = 360.000) | sửa kỳ vọng trong `kiem-tra.js`; code không sai |
| 2 | (Phát hiện khi thiết kế) nếu để `boundaries: [0, 50000, 100000]` thì đơn đúng 100.000 rơi sang nhóm trên | `$bucket` dùng khoảng nửa mở `[lower, upper)` | dùng `[0, 50000, 100001]` + `default: 'tren-100k'`; tiền VND là số nguyên nên nhóm giữa = 50.000…100.000 |
| 3 | Rủi ro: client gửi `price` trong items để tự định giá | `items` lấy nguyên từ body | server chỉ đọc `productCode` + `quantity`, `name`/`price` chép từ product tại thời điểm mua — test gửi `price: 1` và vẫn nhận 12.000 |

## Quyết định

1. **Snapshot** cả `name` và `price` trong `items`; `totalAmount` tính và lưu lúc tạo đơn (report vẫn tính lại từ items để không phụ thuộc một field có thể bị sửa).
2. `code` của product/customer/order được **uppercase + trim** trước khi lưu, tránh `dh001` và `DH001` thành hai đơn khác nhau.
3. Lỗi trùng mã dịch thành **409** với thông báo tiếng Việt; không để `E11000` lọt ra.
4. `GET /orders` không có `page` → trả mảng (nhất quán với Ex2); có `page` → object phân trang, mặc định limit 10.
5. Không có endpoint sửa/xoá đơn: đơn là chứng từ, sửa đơn phải là chức năng riêng (ngoài phạm vi bài).
6. `customer` trong response chi tiết đơn là **thông tin hiện tại** (qua `$lookup`), không phải snapshot — đúng ý "lấy info khách mới nhất"; còn giá hàng thì ngược lại, phải là snapshot.

## Việc chưa làm

- **Review sản phẩm** (mục 5): optional, chưa làm.
- `$jsonSchema` validator, transaction khi tạo đơn nhiều dòng, `status` đơn: buổi sau nói là học thêm, không nằm trong 6 mục chấm.
- Chưa chạy Atlas (mới mongod local); đổi `MONGODB_URI` là xong.
- Chưa có chức năng sửa/huỷ đơn, chưa trừ tồn kho khi đặt hàng (bài không yêu cầu; nếu làm phải là transaction).
