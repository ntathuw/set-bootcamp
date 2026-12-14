// Bản default-export của Gallery: import không cần ngoặc nhọn.
import ProfileDefault from './ProfileDefault.jsx';

export default function GalleryDefault() {
  return (
    <section>
      <h2>Amazing scientists</h2>
      <ProfileDefault />
      <ProfileDefault />
      <ProfileDefault />
    </section>
  );
}
