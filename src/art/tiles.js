// 床と壁の模様（ドット絵を CSS の背景にする）。章ごとに壁の色が変わる：苔の回廊・骨の書庫・星の塔。
import { grid, toSvg } from './pixel.js';

// 決まった並びの乱数（いつも同じ模様）
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg.replace(/class="[^"]*"/, 'xmlns="http://www.w3.org/2000/svg"'))}")`;

// 床の石（16×16）：明るい縁と暗い縁、ところどころの欠け
export function floorTile(base = '#2e3352', lite = '#434a78', dark = '#1c1f33', seed = 7) {
  const g = grid(16), r = rng(seed);
  g.rect(0, 0, 15, 15, base);
  g.line(0, 0, 15, 0, lite).line(0, 0, 0, 15, lite).line(0, 15, 15, 15, dark).line(15, 0, 15, 15, dark);
  for (let i = 0; i < 12; i++) g.p(1 + Math.floor(r() * 14), 1 + Math.floor(r() * 14), r() < 0.5 ? lite : dark);
  g.line(4, 9, 6, 11, dark).p(11, 4, dark).p(12, 5, dark);
  return uri(toSvg(g));
}

// 壁の石組み（32×32）：段ごとにずらしたれんが、その章の色と飾り
const THEMES = {
  base: { brick: '#222638', lite: '#2e334a', dark: '#11131c', deco: null },
  moss: { brick: '#1f2c25', lite: '#2b3b31', dark: '#0f1612', deco: ['#2f6a2a', '#4a9a3e'] },
  bone: { brick: '#30272a', lite: '#3e3335', dark: '#171214', deco: ['#6e6048', '#9a8a6c'] },
  star: { brick: '#221f3e', lite: '#2e2a52', dark: '#100e20', deco: ['#c7b8ff', '#fff1b0'] },
};
export function wallTile(theme = 'base') {
  const t = THEMES[theme] || THEMES.base;
  const g = grid(32), r = rng(theme.length * 97 + 13);
  g.rect(0, 0, 31, 31, t.dark);
  for (let row = 0; row < 4; row++) {
    const y0 = row * 8, off = row % 2 ? 8 : 0;
    for (let k = -1; k < 2; k++) {
      const x0 = off + k * 16;
      g.rect(x0 + 1, y0 + 1, x0 + 15, y0 + 7, t.brick).line(x0 + 1, y0 + 1, x0 + 15, y0 + 1, t.lite).line(x0 + 1, y0 + 1, x0 + 1, y0 + 7, t.lite);
    }
  }
  if (t.deco) {
    if (theme === 'moss') for (let i = 0; i < 9; i++) { const x = Math.floor(r() * 32), y = Math.floor(r() * 32); g.p(x, y, t.deco[0]).p(x + 1, y, t.deco[1]).p(x, y + 1, t.deco[0]); }
    if (theme === 'bone') for (let i = 0; i < 4; i++) { const x = Math.floor(r() * 28), y = Math.floor(r() * 28); g.rect(x, y, x + 3, y, t.deco[1]).p(x, y - 1, t.deco[0]).p(x + 3, y + 1, t.deco[0]); }
    if (theme === 'star') for (let i = 0; i < 5; i++) g.p(Math.floor(r() * 32), Math.floor(r() * 32), t.deco[i % 2]);
  }
  return uri(toSvg(g));
}

// ページに模様の変数を置く（--floor-img・--wall-○○）
export function installPatterns(root = document.documentElement) {
  root.style.setProperty('--floor-img', floorTile());
  root.style.setProperty('--floor-img2', floorTile('#383e62', '#4c5486', '#23263e', 11));
  for (const k of Object.keys(THEMES)) root.style.setProperty('--wall-' + k, wallTile(k));
}
