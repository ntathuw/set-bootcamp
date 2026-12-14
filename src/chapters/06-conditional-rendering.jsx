// ============================================================================
// Chương 6 — Conditional Rendering
// https://react.dev/learn/conditional-rendering
//
// Ba cách render có điều kiện, dùng đúng chỗ thì code rất dễ đọc:
// - if / else       : khi hai nhánh là hai khối JSX lớn.
// - cond ? a : b    : khi chọn giữa hai thứ nhỏ, cùng một vị trí.
// - cond && <X />   : khi có hoặc không có, và cond phải là boolean thật.
// Điểm chết người: 0 && <X /> sẽ render ra số 0, nên phải viết count > 0 && ...
// ============================================================================

import Challenge, { Demo } from '../components/Challenge.jsx';

const sallyList = [
  { name: 'Space suit', isPacked: true, importance: 9 },
  { name: 'Helmet with a golden leaf', isPacked: true, importance: 0 },
  { name: 'Photo of Tam', isPacked: false, importance: 6 },
];

// ---------------------------------------------------------------------------
// Challenge 1: Show an icon for incomplete items with ? :
// Trước: {isPacked && '✅'} — chỉ hiện ✅ khi đã đóng gói, còn lại không hiện gì.
// Sau: thêm nhánh ❌ bằng toán tử ba ngôi. Chọn ? : vì luôn phải hiện MỘT trong
// hai ký hiệu, không có trường hợp "không hiện gì".
// ---------------------------------------------------------------------------
function ItemPacked({ name, isPacked }) {
  return (
    <li>
      {name} {isPacked ? '✅' : '❌'}
    </li>
  );
}

// ---------------------------------------------------------------------------
// Challenge 2: Show the item importance with &&
// Chỉ hiện "(Importance: X)" khi importance khác 0.
// Phải viết importance > 0 (không phải importance) vì 0 && <i> trả về chính số 0
// và React sẽ render số 0 ra màn hình. Dấu cách cũng phải render có điều kiện,
// nếu không sẽ bị "Space suit  " thừa khoảng trắng ở item không có importance.
// ---------------------------------------------------------------------------
function ItemImportance({ name, importance }) {
  return (
    <li>
      {name}
      {importance > 0 && ' '}
      {importance > 0 && <i>(Importance: {importance})</i>}
    </li>
  );
}

// ---------------------------------------------------------------------------
// Challenge 3: Refactor a series of ? : to if and variables
// Trước: 3 điều kiện name === 'tea' lặp lại 3 lần, thông tin của mỗi loại đồ
// uống bị xé ra làm 3 chỗ → thêm 1 loại mới phải sửa 3 nơi.
// Sau: một khối if gán 3 biến, thông tin của mỗi loại nằm liền một mẩu.
// ---------------------------------------------------------------------------
function Drink({ name }) {
  let part, caffeine, age;
  if (name === 'tea') {
    part = 'leaf';
    caffeine = '15–70 mg/cup';
    age = '4,000+ years';
  } else if (name === 'coffee') {
    part = 'bean';
    caffeine = '80–185 mg/cup';
    age = '1,000+ years';
  }
  return (
    <section className="drink">
      <h4>{name}</h4>
      <dl>
        <dt>Part of plant</dt>
        <dd>{part}</dd>
        <dt>Caffeine content</dt>
        <dd>{caffeine}</dd>
        <dt>Age</dt>
        <dd>{age}</dd>
      </dl>
    </section>
  );
}

// Cách gọn hơn nữa: bỏ hẳn điều kiện, tra bảng theo tên. Thêm loại mới chỉ là
// thêm 1 dòng dữ liệu, không đụng vào code render.
const drinks = {
  tea: { part: 'leaf', caffeine: '15–70 mg/cup', age: '4,000+ years' },
  coffee: { part: 'bean', caffeine: '80–185 mg/cup', age: '1,000+ years' },
};

function DrinkFromTable({ name }) {
  const info = drinks[name];
  return (
    <section className="drink">
      <h4>{name}</h4>
      <dl>
        <dt>Part of plant</dt>
        <dd>{info.part}</dd>
        <dt>Caffeine content</dt>
        <dd>{info.caffeine}</dd>
        <dt>Age</dt>
        <dd>{info.age}</dd>
      </dl>
    </section>
  );
}

export default function Chapter06() {
  return (
    <>
      <Challenge
        no={1}
        title="Show an icon for incomplete items with ? :"
        why="Luôn có đúng một trạng thái để hiện (đã gói / chưa gói) nên dùng ? : — mỗi nhánh trả về một chuỗi, đọc là hiểu ngay."
      >
        <Demo label="Sally Ride's Packing List">
          <ul>
            {sallyList.map((item) => (
              <ItemPacked key={item.name} name={item.name} isPacked={item.isPacked} />
            ))}
          </ul>
        </Demo>
      </Challenge>

      <Challenge
        no={2}
        title="Show the item importance with &&"
        why="Dùng && vì có trường hợp không hiện gì. Điều kiện phải là importance > 0: nếu để nguyên importance thì giá trị 0 sẽ bị render thành số 0 trên màn hình."
      >
        <Demo label="Sally Ride's Packing List">
          <ul>
            {sallyList.map((item) => (
              <ItemImportance key={item.name} name={item.name} importance={item.importance} />
            ))}
          </ul>
        </Demo>
      </Challenge>

      <Challenge
        no={3}
        title="Refactor a series of ? : to if and variables"
        why="Gom thông tin của từng loại đồ uống vào một khối if (hoặc một object tra cứu) để mỗi loại nằm gọn một chỗ; thêm loại mới không phải sửa nhiều điều kiện rải rác."
      >
        <Demo label="Dùng if / else if — bản chính của đề">
          <Drink name="tea" />
          <Drink name="coffee" />
        </Demo>
        <Demo label="Gợi ý mở rộng — tra bảng, không còn điều kiện nào">
          <DrinkFromTable name="tea" />
          <DrinkFromTable name="coffee" />
        </Demo>
      </Challenge>
    </>
  );
}
