// ============================================================================
// Chương 5 — Passing Props to a Component
// https://react.dev/learn/passing-props-to-a-component
//
// Props là "đầu vào" của component, giống tham số của hàm:
// - Truyền bằng attribute: <Profile name="Maria" />
// - Đọc bằng destructuring: function Profile({ name }) { ... }
// - Giá trị không phải chuỗi phải đặt trong { }: awards={[...]} size={40}
// - Không sửa props bên trong component (props là chỉ đọc).
// ============================================================================

import Challenge, { Demo } from '../components/Challenge.jsx';
import { avatar, getImageUrl } from '../lib/avatar.js';

// ---------------------------------------------------------------------------
// Challenge 1: Extract a component
// Đề: Gallery lặp lại gần như y hệt khối markup cho 2 nhà khoa học → tách
// thành <Profile /> với các prop khác nhau.
//
// Vì sao: phần giống nhau (khung section, avatar, danh sách) viết 1 lần;
// phần khác nhau (tên, nghề, giải thưởng, phát hiện) trở thành prop.
// awards là mảng nên không cần thêm prop awardCount — dùng awards.length.
// ---------------------------------------------------------------------------
const scientists = [
  {
    imageId: 'szV5sdG',
    name: 'Maria Skłodowska-Curie',
    profession: 'physicist and chemist',
    discovery: 'polonium (chemical element)',
    awards: [
      'Nobel Prize in Physics',
      'Nobel Prize in Chemistry',
      'Davy Medal',
      'Matteucci Medal',
    ],
  },
  {
    imageId: 'YfeOqp2',
    name: 'Katsuko Saruhashi',
    profession: 'geochemist',
    discovery: 'a method for measuring carbon dioxide in seawater',
    awards: ['Miyake Prize for geochemistry', 'Tanaka Prize'],
  },
];

// imageSize có giá trị mặc định → nơi gọi không cần truyền.
function Profile({ imageId, name, profession, awards, discovery, imageSize = 70 }) {
  return (
    <section className="profile">
      <h4>{name}</h4>
      <img
        className="avatar"
        src={avatar(imageId)}
        alt={name}
        width={imageSize}
        height={imageSize}
      />
      <ul>
        <li>
          <b>Profession: </b>
          {profession}
        </li>
        <li>
          <b>Awards: {awards.length} </b>({awards.join(', ')})
        </li>
        <li>
          <b>Discovered: </b>
          {discovery}
        </li>
      </ul>
    </section>
  );
}

// Cách thứ hai mà react.dev cũng chấp nhận: gom cả người vào 1 object rồi
// truyền đúng 1 prop person={{...}} — gọn hơn khi số prop tăng.
function ProfileFromObject({ person, imageSize = 70 }) {
  return (
    <section className="profile">
      <h4>{person.name}</h4>
      <img
        className="avatar"
        src={getImageUrl(person)}
        alt={person.name}
        width={imageSize}
        height={imageSize}
      />
      <ul>
        <li>
          <b>Profession: </b>
          {person.profession}
        </li>
        <li>
          <b>Awards: {person.awards.length} </b>({person.awards.join(', ')})
        </li>
        <li>
          <b>Discovered: </b>
          {person.discovery}
        </li>
      </ul>
    </section>
  );
}

function ExtractComponent() {
  return (
    <>
      <Demo label="Cách 1 — nhiều prop rời (đúng gợi ý của đề)">
        <h3>Notable Scientists</h3>
        {scientists.map((s) => (
          <Profile
            key={s.name}
            imageId={s.imageId}
            name={s.name}
            profession={s.profession}
            discovery={s.discovery}
            awards={s.awards}
          />
        ))}
      </Demo>

      <Demo label="Cách 2 — gom vào 1 prop person={{ ... }}">
        <h3>Notable Scientists</h3>
        {scientists.map((s) => (
          <ProfileFromObject key={s.name} person={s} />
        ))}
      </Demo>
    </>
  );
}

// ---------------------------------------------------------------------------
// Challenge 2: Adjust the image size based on a prop
// Đề: Avatar nhận size (số) nhưng luôn xin ảnh 'b' (bản lớn). Nếu size < 90
// thì xin 's' cho nhẹ; chỉ khi hiển thị lớn hơn 90px mới cần ảnh 'b'.
//
// Vì sao đặt logic này trong Avatar: nơi gọi chỉ cần nói "to bao nhiêu", còn
// chuyện xin ảnh cỡ nào là việc nội bộ của Avatar — sau này đổi cách lấy ảnh
// không phải sửa chỗ nào khác.
// ---------------------------------------------------------------------------
function Avatar({ person, size }) {
  let thumbnailSize = 's';
  if (size > 90) {
    thumbnailSize = 'b';
  }
  return (
    <img
      className="avatar"
      src={getImageUrl(person, thumbnailSize)}
      alt={person.name}
      width={size}
      height={size}
    />
  );
}

function AdjustImageSize() {
  const zara = { name: 'Gregorio Y. Zara', imageId: '7vQD0fP' };
  return (
    <Demo label="size 40 và 70 → xin ảnh 's' (90px) · size 120 → xin ảnh 'b' (320px)">
      <Avatar size={40} person={zara} />
      <Avatar size={70} person={zara} />
      <Avatar size={120} person={zara} />
      <p>
        Mở ảnh ở tab mới sẽ thấy kích thước thật khác nhau: 2 ảnh đầu là bản 90px, ảnh
        cuối là bản 320px.
      </p>
    </Demo>
  );
}

// ---------------------------------------------------------------------------
// Challenge 3: Passing JSX in a children prop
// Đề: tách <Card> ra khỏi markup lặp lại, dùng prop children để mỗi thẻ có
// nội dung khác nhau.
//
// Vì sao: children là "phần ruột" nằm giữa <Card>...</Card>. Nhờ nó Card lo
// phần khung (viền, bo góc, padding), nơi gọi lo phần nội dung — không phải
// tạo prop riêng cho từng loại nội dung.
// ---------------------------------------------------------------------------
function Card({ children }) {
  return (
    <div className="card">
      <div className="card-content">{children}</div>
    </div>
  );
}

// Biến thể chặt hơn: mọi Card đều có tiêu đề → tách title thành prop riêng,
// còn children là phần thân.
function TitledCard({ title, children }) {
  return (
    <div className="card">
      <div className="card-content">
        <h4>{title}</h4>
        {children}
      </div>
    </div>
  );
}

function ChildrenProp() {
  return (
    <>
      <Demo label="Dùng children">
        <Card>
          <h4>Photo</h4>
          <img
            className="avatar"
            src={avatar('OKS67lhm', 'b')}
            alt="Aklilu Lemma"
            width={100}
            height={100}
          />
        </Card>
        <Card>
          <h4>About</h4>
          <p>
            Aklilu Lemma was a distinguished Ethiopian scientist who discovered a
            natural treatment to schistosomiasis.
          </p>
        </Card>
      </Demo>

      <Demo label="Biến thể — thêm prop title, children chỉ còn phần thân">
        <TitledCard title="Photo">
          <img
            className="avatar"
            src={avatar('OKS67lhm', 'b')}
            alt="Aklilu Lemma"
            width={100}
            height={100}
          />
        </TitledCard>
        <TitledCard title="About">
          <p>
            Aklilu Lemma was a distinguished Ethiopian scientist who discovered a
            natural treatment to schistosomiasis.
          </p>
        </TitledCard>
      </Demo>
    </>
  );
}

export default function Chapter05() {
  return (
    <>
      <Challenge
        no={1}
        title="Extract a component"
        why="Phần markup giống nhau viết một lần trong Profile; phần khác nhau trở thành prop. awards là mảng nên dùng awards.length thay vì truyền thêm awardCount."
      >
        <ExtractComponent />
      </Challenge>

      <Challenge
        no={2}
        title="Adjust the image size based on a prop"
        why="Chọn cỡ ảnh là chi tiết nội bộ của Avatar, không phải việc của nơi gọi. Điều kiện size > 90 (chứ không phải >= 90) vì ảnh 's' vốn đã rộng 90px."
      >
        <AdjustImageSize />
      </Challenge>

      <Challenge
        no={3}
        title="Passing JSX in a children prop"
        why="children là JSX nằm giữa thẻ mở và thẻ đóng. Card giữ phần khung dùng lại được, còn nội dung do nơi gọi quyết định — đúng tinh thần composition."
      >
        <ChildrenProp />
      </Challenge>
    </>
  );
}
