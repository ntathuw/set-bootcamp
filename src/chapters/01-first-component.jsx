// ============================================================================
// Chương 1 — Your First Component
// https://react.dev/learn/your-first-component
//
// Quy ước của cả project: mỗi challenge là một component nhỏ, có tiêu đề đúng
// tên đề bài trên react.dev và 1-2 dòng giải thích "vì sao".
//
// Riêng 2 challenge đầu, code gốc của đề là code LỖI (thiếu export / return sai).
// Code lỗi cú pháp không thể tồn tại trong một project build được, nên bản lỗi
// chỉ được ghi lại trong comment — component bên dưới là bản đã sửa.
// ============================================================================

import Challenge, { Demo } from '../components/Challenge.jsx';
import Profile from './ch01-files/Profile.jsx';
import { avatar } from '../lib/avatar.js';

// ---------------------------------------------------------------------------
// Challenge 1: Export the component
// Lỗi gốc: `function Profile() {...}` không có export nên file không export gì,
// import ở nơi khác sẽ gãy. Sửa: thêm "export default" (xem ch01-files/Profile.jsx).
// "export" trơn (named export) sẽ cần import dạng `import { Profile }`, khác hẳn.
// ---------------------------------------------------------------------------
function Challenge1() {
  return (
    <Demo label="Kết quả — Profile được import từ file khác nhờ export default">
      <Profile />
    </Demo>
  );
}

// ---------------------------------------------------------------------------
// Challenge 2: Fix the return statement
// Lỗi gốc:
//     return
//       <img src="..." alt="..." />;
// JavaScript tự chèn `;` ngay sau `return` khi xuống dòng (ASI), nên hàm trả về
// undefined → React báo "Nothing was returned from render".
// Sửa: đưa JSX lên cùng dòng với return, hoặc mở "(" ngay sau return.
// ---------------------------------------------------------------------------
function Challenge2() {
  return (
    <Demo label="Kết quả — return và JSX nằm cùng một biểu thức">
      <img src={avatar('jA8hHMpm')} alt="Katsuko Saruhashi" width={90} height={90} />
    </Demo>
  );
}

// ---------------------------------------------------------------------------
// Challenge 3: Spot the mistake
// Lỗi gốc: khai báo `function profile()` và dùng `<profile />` — chữ thường.
// React coi chữ thường là thẻ HTML thật, nên <profile /> chỉ tạo ra một thẻ lạ
// trong DOM chứ không gọi component. Component của mình phải viết HOA chữ đầu.
// ---------------------------------------------------------------------------
function Challenge3() {
  function ProfileScientist() {
    return <img src={avatar('QIrZWGIs')} alt="Alan L. Hart" width={90} height={90} />;
  }

  return (
    <Demo label="Kết quả — <ProfileScientist /> viết hoa nên được gọi 3 lần">
      <section>
        <h2>Amazing scientists</h2>
        <ProfileScientist />
        <ProfileScientist />
        <ProfileScientist />
      </section>
    </Demo>
  );
}

// ---------------------------------------------------------------------------
// Challenge 4: Your own component
// Đề cho tự viết một component bất kỳ và "đừng quên export".
// Đây là named export — minh chứng cho câu "viết hoa tên + trả về JSX + export".
// ---------------------------------------------------------------------------
export function Congratulations() {
  return (
    <Demo label="Kết quả — component tự viết, dùng named export">
      <h1>Good job!</h1>
      <p>Bạn vừa viết component React đầu tiên: một hàm trả về JSX.</p>
    </Demo>
  );
}

// ---------------------------------------------------------------------------
// Gói cả chương 1
// ---------------------------------------------------------------------------
export default function Chapter01() {
  return (
    <>
      <Challenge
        no={1}
        title="Export the component"
        why="Thiếu export default thì file không xuất ra gì, nơi khác import sẽ lỗi ngay lúc build. Sửa bằng cách export chính hàm Profile."
      >
        <Challenge1 />
      </Challenge>

      <Challenge
        no={2}
        title="Fix the return statement"
        why="Xuống dòng ngay sau return khiến JavaScript tự thêm dấu ; (ASI) và hàm trả về undefined. Phải để JSX cùng dòng hoặc bọc trong ngoặc tròn."
      >
        <Challenge2 />
      </Challenge>

      <Challenge
        no={3}
        title="Spot the mistake"
        why="React phân biệt component với thẻ HTML bằng chữ cái đầu: viết hoa là component, viết thường là thẻ HTML. Vì vậy <profile /> không gọi component nào."
      >
        <Challenge3 />
      </Challenge>

      <Challenge
        no={4}
        title="Your own component"
        why="Một component chỉ cần 2 điều: tên viết hoa và trả về JSX. Export để chương sau có thể import và tái sử dụng."
      >
        <Congratulations />
      </Challenge>
    </>
  );
}
