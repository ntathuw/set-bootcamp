// Script tam: tao anh avatar SVG (2 co: s=90px, b=320px) vao public/avatars.
// Chay 1 lan: node scripts/gen-avatars.mjs — sau do co the xoa script nay.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const people = [
  ['lICfvbD', 'AL', '#1f6feb', '#0b3d91'],
  ['jA8hHMpm', 'KS', '#8250df', '#4c2889'],
  ['QIrZWGIs', 'AH', '#1a7f37', '#0d4d21'],
  ['szV5sdG', 'MS', '#bf3989', '#7d1e57'],
  ['YfeOqp2', 'KS', '#953800', '#5c2200'],
  ['7vQD0fP', 'GZ', '#0550ae', '#032f66'],
  ['MK3eW3A', 'KJ', '#a40e26', '#6b0919'],
  ['mynHUSa', 'MM', '#0f766e', '#0a4f4a'],
  ['bE7W1ji', 'AS', '#6e40c9', '#3f2380'],
  ['IOjWm71', 'PJ', '#9a6700', '#5f3f00'],
  ['lrWQx8l', 'SC', '#1b7c83', '#0d4b50'],
  ['OKS67lhm', 'AL', '#116329', '#0a3d19'],
];

const sizes = [
  ['s', 90],
  ['b', 320],
];

const dir = resolve('public/avatars');
mkdirSync(dir, { recursive: true });

for (const [id, initials, c1, c2] of people) {
  for (const [suffix, px] of sizes) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${px} ${px}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/>
      <stop offset="1" stop-color="${c2}"/>
    </linearGradient>
  </defs>
  <rect width="${px}" height="${px}" fill="url(#g)"/>
  <text x="50%" y="48%" text-anchor="middle" dominant-baseline="middle" font-family="Segoe UI, Arial, sans-serif" font-size="${Math.round(px * 0.36)}" font-weight="700" fill="#ffffff">${initials}</text>
  <text x="50%" y="80%" text-anchor="middle" font-family="Consolas, monospace" font-size="${Math.round(px * 0.12)}" fill="rgba(255,255,255,0.8)">${px}px</text>
</svg>
`;
    writeFileSync(resolve(dir, `${id}${suffix}.svg`), svg, 'utf8');
  }
}

console.log(`created ${people.length * sizes.length} avatar files in public/avatars`);
