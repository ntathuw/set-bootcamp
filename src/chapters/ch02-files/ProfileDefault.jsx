// Cách 2: DEFAULT EXPORT — `export default function ProfileDefault()`.
// Mỗi file chỉ có tối đa 1 default export, và khi import được tự đặt tên:
//     import ProfileDefault from './ProfileDefault.jsx';
// (Đặt tên khác cũng được, vì default export không gắn với tên cụ thể.)
import { avatar } from '../../lib/avatar.js';

export default function ProfileDefault() {
  return <img src={avatar('QIrZWGIs')} alt="Alan L. Hart" width={90} height={90} />;
}
