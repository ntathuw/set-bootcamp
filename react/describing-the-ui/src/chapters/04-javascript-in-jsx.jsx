// ============================================================================
// Chương 4 — JavaScript in JSX with Curly Braces
// https://react.dev/learn/javascript-in-jsx-with-curly-braces
//
// Ý chính của chương: dấu { } trong JSX là "cửa sổ" mở sang JavaScript.
// - Trong { } chỉ viết được BIỂU THỨC (expression) — có giá trị trả về.
// - Ngoặc kép thì luôn là chuỗi: src="abc" là chuỗi, src={abc} là biến.
// - Muốn style thì phải là object → nên mới có "ngoặc kép đôi": style={{...}}.
// ============================================================================

import Challenge, { Demo } from '../components/Challenge.jsx';
import { avatar } from '../lib/avatar.js';

// Dữ liệu dùng chung cho cả 3 challenge (giống sandbox của react.dev).
const person = {
  name: 'Gregorio Y. Zara',
  imageId: '7vQD0fP',
  imageSize: 's',
  theme: {
    backgroundColor: 'black',
    color: 'pink',
  },
};

// ---------------------------------------------------------------------------
// Challenge 1: Fix the mistake
// Lỗi gốc: <h1>{person}'s Todos</h1> — đưa cả OBJECT vào chỗ cần text.
// React không biết hiển thị object thế nào nên ném lỗi
// "Objects are not valid as a React child". Sửa: lấy đúng thuộc tính {person.name}.
// ---------------------------------------------------------------------------
function FixTheMistake() {
  return (
    <div style={person.theme}>
      <h4>{person.name}&apos;s Todos</h4>
      <img
        className="avatar"
        src={avatar(person.imageId)}
        alt={person.name}
        width={90}
        height={90}
      />
      <ul>
        <li>Improve the videophone</li>
        <li>Prepare aeronautics lectures</li>
        <li>Work on the alcohol-fuelled engine</li>
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Challenge 2: Extract information into an object
// Đưa URL ảnh vào chính object person (person.imageUrl) thay vì viết cứng
// trong <img>. Nhờ vậy đổi ảnh chỉ cần sửa 1 chỗ trong data, không phải lục JSX.
// ---------------------------------------------------------------------------
const personWithImage = {
  name: 'Gregorio Y. Zara',
  imageUrl: avatar('7vQD0fP'),
  theme: {
    backgroundColor: 'black',
    color: 'pink',
  },
};

function ExtractInfo() {
  return (
    <div style={personWithImage.theme}>
      <h4>{personWithImage.name}&apos;s Todos</h4>
      <img
        className="avatar"
        src={personWithImage.imageUrl}
        alt={personWithImage.name}
        width={90}
        height={90}
      />
      <p>URL ảnh giờ nằm trong data (person.imageUrl), JSX chỉ đọc ra.</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Challenge 3: Write an expression inside JSX curly braces
// Lỗi gốc: src="{baseUrl}{person.imageId}..." — để trong ngoặc kép thì cả cụm
// chỉ là một CHUỖI, không được tính toán. Sửa: bỏ ngoặc kép, dùng 1 cặp { }
// bao quanh một biểu thức cộng chuỗi.
//
// Ghi chú diễn giải: đề dùng phần mở rộng '.jpg' vì ảnh trên react.dev là .jpg.
// Project này dùng ảnh local .svg nên mở rộng là '.svg'; cấu trúc 4 phần
// (baseUrl + imageId + imageSize + ext) giữ nguyên.
// ---------------------------------------------------------------------------
const baseUrl = `${import.meta.env.BASE_URL}avatars/`;

function getImageUrl(p) {
  return baseUrl + p.imageId + p.imageSize + '.svg';
}

function WriteExpression() {
  return (
    <>
      <Demo label="Cách 1 — cộng chuỗi ngay trong JSX">
        <div style={person.theme}>
          <h4>{person.name}&apos;s Todos</h4>
          {/* Một cặp ngoặc nhọn = một biểu thức JavaScript */}
          <img
            className="avatar"
            src={baseUrl + person.imageId + person.imageSize + '.svg'}
            alt={person.name}
            width={90}
            height={90}
          />
          <p>imageId = {person.imageId}, imageSize = {person.imageSize}</p>
        </div>
      </Demo>

      <Demo label="Cách 2 — đưa biểu thức ra thành hàm cho JSX gọn lại">
        <div style={person.theme}>
          <h4>{person.name}&apos;s Todos</h4>
          <img
            className="avatar"
            src={getImageUrl(person)}
            alt={person.name}
            width={90}
            height={90}
          />
          <p>src = getImageUrl(person) — JSX không còn chi tiết cộng chuỗi.</p>
        </div>
      </Demo>
    </>
  );
}

export default function Chapter04() {
  return (
    <>
      <Challenge
        no={1}
        title="Fix the mistake"
        why="{ } nhận biểu thức, mà person là cả một object. React chỉ render được giá trị vô hướng (chuỗi/số), nên phải trỏ tới person.name để lấy ra chuỗi."
      >
        <Demo>
          <FixTheMistake />
        </Demo>
      </Challenge>

      <Challenge
        no={2}
        title="Extract information into an object"
        why="Dữ liệu (URL ảnh) nên nằm cùng chỗ với dữ liệu khác của người đó, không nằm rải trong JSX. Sau này đổi ảnh chỉ sửa một dòng trong object."
      >
        <Demo>
          <ExtractInfo />
        </Demo>
      </Challenge>

      <Challenge
        no={3}
        title="Write an expression inside JSX curly braces"
        why="Ngoặc kép biến mọi thứ thành chuỗi, nên {baseUrl}... trong ngoặc kép chỉ là text. Bỏ ngoặc kép và để 1 cặp { } bao cả biểu thức thì JavaScript mới thực sự cộng chuỗi."
      >
        <WriteExpression />
      </Challenge>
    </>
  );
}
