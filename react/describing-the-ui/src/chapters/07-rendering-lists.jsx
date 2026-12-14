// ============================================================================
// Chương 7 — Rendering Lists
// https://react.dev/learn/rendering-lists
//
// Công thức: array.map(item => <X key={...} />) — React nhận vào một mảng JSX.
// - key phải là duy nhất TRONG CÙNG một mảng, và ổn định giữa các lần render.
// - Đừng dùng index làm key nếu danh sách có thể đổi thứ tự / chèn / xoá.
// - key phải nằm trên phần tử được lặp, không phải trên <div> bên trong component.
// ============================================================================

import { Fragment } from 'react';
import Challenge, { Demo } from '../components/Challenge.jsx';
import { people } from '../data/people.js';
import { recipes } from '../data/recipes.js';
import { getImageUrl } from '../lib/avatar.js';

// ---------------------------------------------------------------------------
// Challenge 1: Splitting a list in two
// Đề: đang render 1 danh sách tất cả mọi người → tách thành "Chemists" và
// "Everyone Else".
//
// Vì sao filter 2 lần: mỗi danh sách chỉ cần đúng người của nó nên code map
// phía sau không phải chứa điều kiện. Phần render lặp lại được tách thành
// <ListSection> — cùng một khung, khác dữ liệu truyền vào.
// ---------------------------------------------------------------------------
function ListSection({ title, people: sectionPeople }) {
  return (
    <>
      <h4>{title}</h4>
      <ul className="scientist-list">
        {sectionPeople.map((person) => (
          <li key={person.id}>
            <img src={getImageUrl(person)} alt={person.name} />
            <p>
              <b>{person.name}:</b> {person.profession} known for{' '}
              {person.accomplishment}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

function SplitList() {
  const chemists = people.filter((person) => person.profession === 'chemist');
  const everyoneElse = people.filter((person) => person.profession !== 'chemist');

  return (
    <Demo>
      <h3>Scientists</h3>
      <ListSection title="Chemists" people={chemists} />
      <ListSection title="Everyone Else" people={everyoneElse} />
    </Demo>
  );
}

// ---------------------------------------------------------------------------
// Challenge 2: Nested lists in one component
// Đề: mỗi recipe hiện tên ở <h2> và danh sách nguyên liệu ở <ul>.
//
// Vì sao 2 lần map: dữ liệu có 2 tầng (công thức → nguyên liệu) thì JSX cũng
// lặp 2 tầng, và mỗi tầng cần key riêng của chính nó.
// ingredients không có id, dùng chính tên nguyên liệu làm key vì trong một
// công thức không có nguyên liệu trùng tên.
// ---------------------------------------------------------------------------
function RecipeList() {
  return (
    <Demo>
      <h3>Recipes</h3>
      {recipes.map((recipe) => (
        <div key={recipe.id}>
          <h4>{recipe.name}</h4>
          <ul>
            {recipe.ingredients.map((ingredient) => (
              <li key={ingredient}>{ingredient}</li>
            ))}
          </ul>
        </div>
      ))}
    </Demo>
  );
}

// ---------------------------------------------------------------------------
// Challenge 3: Extracting a list item component
// Đề: tách <Recipe> nhận id, name, ingredients. Câu hỏi: key đặt ở đâu, vì sao?
//
// Đáp án: key đặt trên <Recipe> ở nơi gọi, KHÔNG đặt trên <div> bên trong
// Recipe. Vì key chỉ có ý nghĩa với phần tử đang nằm trong mảng — mảng ở đây là
// mảng các <Recipe>, nên key phải thuộc về <Recipe>.
// {...recipe} là cách viết tắt: truyền mọi thuộc tính của object thành prop.
// ---------------------------------------------------------------------------
function Recipe({ name, ingredients }) {
  return (
    <div>
      <h4>{name}</h4>
      <ul>
        {ingredients.map((ingredient) => (
          <li key={ingredient}>{ingredient}</li>
        ))}
      </ul>
    </div>
  );
}

function ExtractedRecipeList() {
  return (
    <Demo label="key nằm trên <Recipe>, dữ liệu truyền bằng {...recipe}">
      <h3>Recipes</h3>
      {recipes.map((recipe) => (
        <Recipe {...recipe} key={recipe.id} />
      ))}
    </Demo>
  );
}

// ---------------------------------------------------------------------------
// Challenge 4: List with a separator
// Đề: chèn <hr /> GIỮA các dòng thơ, không có ở đầu và cuối, chạy được với
// số dòng bất kỳ.
//
// Vì sao không dùng map: mỗi dòng giờ sinh ra 2 phần tử (hr + p) trừ dòng đầu,
// nên map 1-1 không đủ. Hai cách:
//   (a) vòng lặp thủ công: đẩy hr vào trước mỗi dòng rồi bỏ hr đầu tiên.
//       Lưu ý mỗi phần tử trong cùng mảng phải có key khác nhau → thêm hậu tố.
//   (b) <Fragment key={i}> bọc cặp hr + p; Fragment viết đầy đủ mới nhận key.
// ---------------------------------------------------------------------------
const poem = {
  lines: ['I write, erase, rewrite', 'Erase again, and then', 'A poppy blooms.'],
};

function PoemManualLoop() {
  const output = [];
  poem.lines.forEach((line, i) => {
    if (i > 0) {
      output.push(<hr key={`${i}-separator`} />);
    }
    output.push(<p key={`${i}-text`}>{line}</p>);
  });

  return (
    <Demo label="Cách 1 — vòng lặp thủ công, chỉ chèn hr khi i > 0">
      <article className="poem">{output}</article>
    </Demo>
  );
}

function PoemFragment() {
  return (
    <Demo label="Cách 2 — Fragment có key, mỗi dòng tự quyết định có hr hay không">
      <article className="poem">
        {poem.lines.map((line, i) => (
          <Fragment key={i}>
            {i > 0 && <hr />}
            <p>{line}</p>
          </Fragment>
        ))}
      </article>
    </Demo>
  );
}

export default function Chapter07() {
  return (
    <>
      <Challenge
        no={1}
        title="Splitting a list in two"
        why="Lọc dữ liệu trước rồi mới map, để phần render không phải chứa điều kiện. Khung hiển thị giống nhau nên tách <ListSection> và truyền people vào."
      >
        <SplitList />
      </Challenge>

      <Challenge
        no={2}
        title="Nested lists in one component"
        why="Hai tầng dữ liệu thì hai lần map, mỗi tầng một key riêng: recipe.id cho tầng ngoài, tên nguyên liệu cho tầng trong."
      >
        <RecipeList />
      </Challenge>

      <Challenge
        no={3}
        title="Extracting a list item component"
        why="key thuộc về phần tử nằm trong mảng, nên khi tách component phải để key lại bên ngoài: <Recipe ... key={recipe.id} />, không đặt trong Recipe."
      >
        <ExtractedRecipeList />
      </Challenge>

      <Challenge
        no={4}
        title="List with a separator"
        why="Mỗi dòng giờ sinh 2 phần tử nên map 1-1 không đủ: hoặc dựng mảng thủ công, hoặc bọc mỗi dòng trong <Fragment key={i}>. hr chỉ xuất hiện khi i > 0 nên không có ở đầu; không có ở cuối vì hr luôn đứng trước p."
      >
        <PoemManualLoop />
        <PoemFragment />
      </Challenge>
    </>
  );
}
