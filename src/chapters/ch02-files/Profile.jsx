// Cách 1: NAMED EXPORT — `export function Profile()`.
// Nơi dùng phải import bằng ngoặc nhọn và đúng tên:
//     import { Profile } from './Profile.jsx';
// File này KHÔNG có default export, nên `import Profile from ...` sẽ lỗi.
import { avatar } from '../../lib/avatar.js';

export function Profile() {
  return <img src={avatar('QIrZWGIs')} alt="Alan L. Hart" width={90} height={90} />;
}
