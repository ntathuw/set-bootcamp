// ============================================================================
// App — render 7 chương theo đúng thứ tự của react.dev, kèm mục lục để nhảy
// nhanh tới từng chương. Mỗi chương là 1 component gói toàn bộ challenge của nó.
// ============================================================================

import Chapter01 from './chapters/01-first-component.jsx';
import Chapter02 from './chapters/02-importing-exporting.jsx';
import Chapter03 from './chapters/03-writing-markup-with-jsx.jsx';
import Chapter04 from './chapters/04-javascript-in-jsx.jsx';
import Chapter05 from './chapters/05-passing-props.jsx';
import Chapter06 from './chapters/06-conditional-rendering.jsx';
import Chapter07 from './chapters/07-rendering-lists.jsx';

// Danh sách chương — cũng là nguồn dữ liệu cho mục lục, nên thêm/bớt chương
// chỉ cần sửa một chỗ.
const chapters = [
  {
    id: 'ch01',
    no: 1,
    title: 'Your First Component',
    url: 'https://react.dev/learn/your-first-component',
    challenges: 4,
    Component: Chapter01,
  },
  {
    id: 'ch02',
    no: 2,
    title: 'Importing and Exporting Components',
    url: 'https://react.dev/learn/importing-and-exporting-components',
    challenges: 1,
    Component: Chapter02,
  },
  {
    id: 'ch03',
    no: 3,
    title: 'Writing Markup with JSX',
    url: 'https://react.dev/learn/writing-markup-with-jsx',
    challenges: 1,
    Component: Chapter03,
  },
  {
    id: 'ch04',
    no: 4,
    title: 'JavaScript in JSX with Curly Braces',
    url: 'https://react.dev/learn/javascript-in-jsx-with-curly-braces',
    challenges: 3,
    Component: Chapter04,
  },
  {
    id: 'ch05',
    no: 5,
    title: 'Passing Props to a Component',
    url: 'https://react.dev/learn/passing-props-to-a-component',
    challenges: 3,
    Component: Chapter05,
  },
  {
    id: 'ch06',
    no: 6,
    title: 'Conditional Rendering',
    url: 'https://react.dev/learn/conditional-rendering',
    challenges: 3,
    Component: Chapter06,
  },
  {
    id: 'ch07',
    no: 7,
    title: 'Rendering Lists',
    url: 'https://react.dev/learn/rendering-lists',
    challenges: 4,
    Component: Chapter07,
  },
];

const totalChallenges = chapters.reduce((sum, c) => sum + c.challenges, 0);

export default function App() {
  return (
    <div className="page" id="top">
      <h1 className="page-title">Describing the UI — 7 chương đầu</h1>
      <p className="page-sub">
        {chapters.length} chương · {totalChallenges} challenge đã giải · nguồn: react.dev.
        Phạm vi dừng ở Rendering Lists (không gồm Keeping Components Pure và
        Understanding Your UI as a Tree).
      </p>

      {/* Mục lục: bấm vào để nhảy tới section tương ứng (dùng id + href="#...") */}
      <nav className="toc">
        <h2>Mục lục</h2>
        <ol>
          {chapters.map((c) => (
            <li key={c.id}>
              <a href={`#${c.id}`}>
                {c.no}. {c.title}
              </a>{' '}
              <span className="count">— {c.challenges} challenge</span>
            </li>
          ))}
        </ol>
      </nav>

      {chapters.map(({ id, no, title, url, challenges, Component }) => (
        <section className="chapter" id={id} key={id}>
          <h2>
            Chương {no} — {title}
          </h2>
          <p className="chapter-meta">
            {challenges} challenge ·{' '}
            <a href={url} target="_blank" rel="noreferrer">
              {url.replace('https://react.dev/learn/', 'react.dev/learn/')}
            </a>{' '}
            · <a className="top-link" href="#top">↑ Mục lục</a>
          </p>
          <Component />
        </section>
      ))}
    </div>
  );
}
