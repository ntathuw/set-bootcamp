// ============================================================================
// Chương 2 — Importing and Exporting Components
// https://react.dev/learn/importing-and-exporting-components
//
// Chương này chỉ có 1 challenge, nhưng đề yêu cầu làm 2 lần: một lần với named
// export, một lần với default export. Vì vậy chương có 2 bộ file thật trong
// ch02-files/ — đây là minh chứng mạnh nhất: build chỉ thành công khi mọi cặp
// export/import khớp nhau.
//
// Khác biệt cốt lõi:
//   | Kiểu     | Export                              | Import                             |
//   | Default  | export default function Button() {} | import Button from './Button.jsx'  |
//   | Named    | export function Button() {}         | import { Button } from './Button.jsx' |
// ============================================================================

import Challenge, { Demo } from '../components/Challenge.jsx';
import AppNamed from './ch02-files/AppNamed.jsx';
import AppDefault from './ch02-files/AppDefault.jsx';

// ---------------------------------------------------------------------------
// Challenge 1: Split the components further
// Đề: Gallery.js đang export cả Profile lẫn Gallery (rối). Tách Profile ra
// Profile.js, rồi App render cả <Profile /> và <Gallery />.
//
// Vì sao phải tách: mỗi file nên có một "vai" rõ ràng. Khi một file vừa là
// "thư viện component" vừa là "trang", người đọc không biết cái nào dùng ở đâu,
// và mọi thay đổi nhỏ vào Profile đều kéo theo file Gallery.
//
// Cách 1 (named export): AppNamed.jsx + Gallery.jsx + Profile.jsx
// Cách 2 (default export): AppDefault.jsx + GalleryDefault.jsx + ProfileDefault.jsx
// ---------------------------------------------------------------------------
function Challenge1() {
  return (
    <>
      <Demo label="Cách 1 — named export (import { Profile })">
        <AppNamed />
      </Demo>
      <Demo label="Cách 2 — default export (import ProfileDefault)">
        <AppDefault />
      </Demo>
    </>
  );
}

export default function Chapter02() {
  return (
    <Challenge
      no={1}
      title="Split the components further"
      why="Tách Profile sang file riêng để mỗi file một trách nhiệm; và vì Profile đã rời file nên cả App lẫn Gallery đều phải import lại. Làm được với cả named export và default export để thấy cặp export/import phải khớp nhau."
    >
      <Challenge1 />
    </Challenge>
  );
}
