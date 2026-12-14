// ============================================================================
// Chương 3 — Writing Markup with JSX
// https://react.dev/learn/writing-markup-with-jsx
//
// Chương có 1 challenge: "Convert some HTML to JSX".
// Đoạn HTML dán vào component có 4 lỗi, tương ứng đúng 3 quy tắc của JSX:
//   1. Chỉ được trả về MỘT phần tử gốc  → <div> và <p> đang đứng ngang hàng.
//   2. Mọi thẻ phải đóng                    → <br> phải là <br />.
//   3. Thuộc tính/attribute viết camelCase  → class phải là className.
// Lỗi thứ 4 (không phải quy tắc mà là lỗi thật): <b><i>...</b></i> lồng sai thứ
// tự, JSX bắt buộc đóng thẻ theo đúng thứ tự đã mở.
// ============================================================================

import Challenge, { Demo } from '../components/Challenge.jsx';

const brokenHtml = `<div class="intro">
  <h1>Welcome to my website!</h1>
</div>
<p class="summary">
  You can find my thoughts here.
  <br><br>
  <b>And <i>pictures</b></i> of scientists!
</p>`;

// ---------------------------------------------------------------------------
// Challenge 1: Convert some HTML to JSX
// Bản dưới đây là HTML đã được "dịch" sang JSX và bọc trong 1 <div> gốc.
// className thay cho class vì JSX là JavaScript: "class" là từ khoá của JS,
// nên React dùng tên prop className để tránh đụng.
// ---------------------------------------------------------------------------
function Bio() {
  return (
    <div>
      <div className="intro">
        <h1>Welcome to my website!</h1>
      </div>
      <p className="summary">
        You can find my thoughts here.
        <br />
        <br />
        <b>
          And <i>pictures</i>
        </b>{' '}
        of scientists!
      </p>
    </div>
  );
}

export default function Chapter03() {
  return (
    <Challenge
      no={1}
      title="Convert some HTML to JSX"
      why="Sửa 4 chỗ: bọc 1 phần tử gốc, đổi class → className, đóng thẻ <br />, và lồng lại <b><i> đúng thứ tự. Đây là 3 quy tắc JSX cộng thêm 1 lỗi lồng thẻ."
    >
      <Demo label="HTML gốc — không phải JSX hợp lệ">
        <pre>
          <code>{brokenHtml}</code>
        </pre>
      </Demo>
      <Demo label="Kết quả — JSX hợp lệ">
        <div className="bio">
          <Bio />
        </div>
      </Demo>
    </Challenge>
  );
}
