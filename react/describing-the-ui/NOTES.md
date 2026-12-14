# NOTES — Describing the UI (7 chương đầu của react.dev)

Project học React: giải **hết 19 challenge** của 7 chương đầu section *Describing the UI*.

Phạm vi: **dừng ở Rendering Lists**. Không bao gồm *Keeping Components Pure* và
*Understanding Your UI as a Tree*.

## Cách chạy

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # build ra dist/
npm run preview   # http://localhost:4173 — xem bản đã build
```

Mở trang là thấy mục lục 7 chương, bấm vào từng chương để nhảy tới. Mỗi challenge
nằm trong một khung riêng: tiêu đề đúng tên đề bài trên react.dev + 1-2 dòng
giải thích "vì sao", bên dưới là kết quả render thật.

## Bảng challenge

| Chương | Challenge | File / component | Điểm cần nhớ |
| --- | --- | --- | --- |
| 1. Your First Component | 1. Export the component | `chapters/ch01-files/Profile.jsx` → `Challenge1` | Thiếu `export default` thì file không xuất ra gì, nơi khác import sẽ lỗi ngay khi build. `export` trơn là *named export*, khác `export default`. |
| 1 | 2. Fix the return statement | `01-first-component.jsx` → `Challenge2` | `return` xuống dòng → JavaScript tự chèn `;` (ASI) → hàm trả về `undefined` → "Nothing was returned from render". Để JSX cùng dòng hoặc mở `(` ngay sau `return`. |
| 1 | 3. Spot the mistake | `Challenge3` | Tên component **phải viết hoa chữ đầu**; chữ thường bị React hiểu là thẻ HTML nên `<profile />` không gọi component nào. |
| 1 | 4. Your own component | `Congratulations` (named export) | Component chỉ cần: hàm tên viết hoa, trả về JSX, có export. |
| 2. Importing and Exporting | 1. Split the components further | `ch02-files/` (Profile, Gallery, AppNamed, ProfileDefault, GalleryDefault, AppDefault) | Mỗi file một vai. Cặp export/import phải khớp: named ↔ `import { X }`, default ↔ `import X`. Component bị tách sang file mới thì **mọi nơi dùng nó đều phải import lại**. |
| 3. Writing Markup with JSX | 1. Convert some HTML to JSX | `03-writing-markup-with-jsx.jsx` → `Bio` | 4 lỗi: (a) hai phần tử gốc → bọc 1 `<div>`; (b) `class` → `className`; (c) `<br>` → `<br />`; (d) `<b><i>...</b></i>` lồng sai thứ tự. |
| 4. JavaScript in JSX | 1. Fix the mistake | `FixTheMistake` | `{ }` nhận **biểu thức**; đưa cả object `person` vào chỗ cần text → "Objects are not valid as a React child". Phải `{person.name}`. |
| 4 | 2. Extract information into an object | `ExtractInfo` | URL ảnh là **dữ liệu**, nên nằm trong object `person.imageUrl` chứ không viết cứng trong JSX. |
| 4 | 3. Write an expression inside JSX curly braces | `WriteExpression` (2 cách) | Ngoặc kép luôn tạo chuỗi → `src="{baseUrl}..."` chỉ là text. Bỏ ngoặc kép, một cặp `{ }` bao cả biểu thức; hoặc tách ra hàm `getImageUrl(person)`. |
| 5. Passing Props | 1. Extract a component | `Profile`, `ProfileFromObject` | Prop giống tham số hàm; giá trị không phải chuỗi phải đặt trong `{ }` (`awards={[...]}`). Có mảng `awards` thì dùng `awards.length`, không cần thêm prop `awardCount`. Default prop: `imageSize = 70`. |
| 5 | 2. Adjust the image size based on a prop | `Avatar` | Chọn cỡ ảnh là việc **nội bộ** của component: `size > 90` thì xin ảnh `'b'`, còn lại `'s'`. Nơi gọi chỉ cần nói "to bao nhiêu". |
| 5 | 3. Passing JSX in a `children` prop | `Card`, `TitledCard` | `children` là JSX nằm giữa thẻ mở/đóng. Card giữ phần khung, nơi gọi quyết định nội dung → composition. Muốn mọi card đều có tiêu đề thì tách thêm prop `title`. |
| 6. Conditional Rendering | 1. Show an icon for incomplete items with `? :` | `ItemPacked` | `? :` dùng khi **luôn** phải hiện một trong hai thứ: `{isPacked ? '✅' : '❌'}`. |
| 6 | 2. Show the item importance with `&&` | `ItemImportance` | Phải viết `importance > 0 && ...`, không viết `importance && ...`: nếu không, giá trị `0` sẽ bị render thành số 0. Dấu cách cũng phải render có điều kiện. |
| 6 | 3. Refactor a series of `? :` to `if` and variables | `Drink`, `DrinkFromTable` | Gom dữ liệu của từng loại vào **một chỗ** (khối `if` hoặc object tra cứu) thay vì rải qua nhiều điều kiện; thêm loại mới chỉ sửa một nơi. |
| 7. Rendering Lists | 1. Splitting a list in two | `SplitList`, `ListSection` | `filter` trước rồi `map`, để phần render không phải chứa điều kiện. Phần khung lặp lại tách thành `<ListSection>` nhận `people` qua prop. |
| 7 | 2. Nested lists in one component | `RecipeList` | Dữ liệu 2 tầng → 2 lần `map`, **mỗi tầng một key riêng**. Nguyên liệu không có id thì dùng chính tên làm key (trong 1 công thức không trùng tên). |
| 7 | 3. Extracting a list item component | `Recipe`, `ExtractedRecipeList` | `key` đặt trên `<Recipe>` **ở nơi gọi**, không đặt trên `<div>` bên trong Recipe — key thuộc về phần tử nằm trong mảng. `{...recipe}` là viết tắt truyền toàn bộ thuộc tính thành prop. |
| 7 | 4. List with a separator | `PoemManualLoop`, `PoemFragment` | Mỗi dòng sinh 2 phần tử nên `map` 1-1 không đủ. Hai cách: dựng mảng thủ công (mỗi phần tử cần key khác nhau, thêm hậu tố `-separator`/`-text`), hoặc `<Fragment key={i}>` — phải viết `Fragment` đầy đủ vì `<>` không nhận `key`. `<hr />` chỉ khi `i > 0` nên không có ở đầu, và không có ở cuối vì hr luôn đứng trước `<p>`. |

## Những chỗ phải diễn giải so với đề react.dev

| # | Vấn đề | Cách xử lý trong project |
| --- | --- | --- |
| 1 | Challenge 1.1 (export), 1.2 (return), 1.3 (chữ hoa), 4.1 (`{person}`) là **code lỗi**. Code lỗi cú pháp không thể tồn tại trong project build được. | Bản lỗi được ghi nguyên văn trong comment ngay trên component; component bên dưới là **bản đã sửa**. Riêng 1.1 dùng file thật `ch01-files/Profile.jsx` để chứng minh `export default` hoạt động ở mức module. |
| 2 | Ảnh trong sandbox là ảnh trên `react.dev`. | Tạo 24 file SVG trong `public/avatars/` theo đúng quy ước tên của react.dev (`<imageId><size>`, size `s` = 90px, `b` = 320px). Nhờ vậy project chạy **offline** mà vẫn giữ được ý nghĩa của challenge "Adjust the image size based on a prop" (mở ảnh tab mới thấy khác kích thước). |
| 3 | Chương 2 chỉ có 1 challenge nhưng đề yêu cầu làm **hai lần**: một lần named export, một lần default export. | Tách thành 2 bộ file thật (`AppNamed/Gallery/Profile` và `AppDefault/GalleryDefault/ProfileDefault`), render cả hai trong cùng challenge. |
| 4 | Sandbox của đề dùng `<h1>` cho nội dung bên trong. | Đổi thành `<h4>`/`<h3>` trong demo để không phá cấu trúc heading của trang tổng hợp. Nội dung và logic giữ nguyên. |
| 5 | Challenge 4.3 nói phần mở rộng file luôn là `'.jpg'`. | Ảnh local là `.svg` nên dùng `'.svg'`; **cấu trúc 4 phần** (baseUrl + imageId + imageSize + ext) giữ nguyên — đó mới là điều đề muốn dạy. |
| 6 | Một số challenge có nhiều lời giải (4.3, 5.1, 6.3, 7.1, 7.4). | Giải **cách chính của đề** và thêm biến thể thứ hai ngay bên dưới để so sánh (đánh dấu "Cách 1 / Cách 2"), thay vì chọn một cách rồi bỏ cách kia. |
