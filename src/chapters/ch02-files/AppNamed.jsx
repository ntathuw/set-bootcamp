// App "cách 1": Named export cho Profile, default export cho Gallery.
// Mỗi component một kiểu export khác nhau — đúng yêu cầu "làm được với cả 2 kiểu".
import Gallery from './Gallery.jsx';
import { Profile } from './Profile.jsx';

export default function AppNamed() {
  return (
    <div>
      <Profile />
      <Gallery />
    </div>
  );
}
