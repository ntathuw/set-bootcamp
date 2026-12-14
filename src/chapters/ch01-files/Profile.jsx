// File rieng cho challenge 1 — "Export the component".
//
// Ban loi tren react.dev KHONG co "export default" o dau ham, nen file nay khong
// export gi ca. Khi file khong export gi thi `import Profile from './Profile.jsx'`
// se bao loi ngay luc build: "does not provide an export named 'default'".
// Vi vay ban sua o day chinh la 2 tu khoa "export default".
import { avatar } from '../../lib/avatar.js';

export default function Profile() {
  return <img src={avatar('lICfvbD')} alt="Aklilu Lemma" width={181} height={181} />;
}
