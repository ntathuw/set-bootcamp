// App "cách 2": tất cả đều dùng default export.
// So sánh với AppNamed.jsx: chỉ khác dấu ngoặc nhọn ở câu import.
import GalleryDefault from './GalleryDefault.jsx';
import ProfileDefault from './ProfileDefault.jsx';

export default function AppDefault() {
  return (
    <div>
      <ProfileDefault />
      <GalleryDefault />
    </div>
  );
}
