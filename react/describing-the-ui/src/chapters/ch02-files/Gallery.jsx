// Gallery là DEFAULT export, và bản thân nó cũng dùng Profile của file khác.
// Nhắc lại đúng câu hỏi gợi ý của đề: "Doesn't Gallery use Profile, too?"
// → export xong chưa đủ, nơi gọi component vẫn phải import.
import { Profile } from './Profile.jsx';

export default function Gallery() {
  return (
    <section>
      <h2>Amazing scientists</h2>
      <Profile />
      <Profile />
      <Profile />
    </section>
  );
}
