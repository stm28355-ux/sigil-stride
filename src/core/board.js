// 5×5 の盤と形（ポリオミノ）の道具。マスの番号は y*5+x（左下が 0、右へ x、上へ y）。
// 塗りや形はマスの集まりを 25 ビットの数（マスク）で持つ。

export const N = 5;
export const CELLS = N * N;
export const FULL = (1 << CELLS) - 1;

export const bit = (i) => 1 << i;
export const idx = (x, y) => y * N + x;
export const xOf = (i) => i % N;
export const yOf = (i) => (i / N) | 0;

export function popcount(m) {
  m = m - ((m >>> 1) & 0x55555555);
  m = (m & 0x33333333) + ((m >>> 2) & 0x33333333);
  return (((m + (m >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

export function cellsOf(m) {
  const out = [];
  for (let i = 0; i < CELLS; i++) if (m & (1 << i)) out.push(i);
  return out;
}

export const DIRS = { W: [0, 1], S: [0, -1], A: [-1, 0], D: [1, 0] };
export const DIR_KEYS = ['W', 'A', 'S', 'D'];

// 隣のマス（外なら -1）
export function step(i, d) {
  const [dx, dy] = DIRS[d];
  const x = xOf(i) + dx, y = yOf(i) + dy;
  if (x < 0 || y < 0 || x >= N || y >= N) return -1;
  return idx(x, y);
}

// 2つのマスが隣なら、その向き（W/A/S/D）。違えば null
export function dirBetween(from, to) {
  for (const d of DIR_KEYS) if (step(from, d) === to) return d;
  return null;
}

// 絵の文字（上の行から、# が埋まり）→ [[x,y],...]（y は上が大きい）
export function cellsFromArt(art) {
  const H = art.length, out = [];
  art.forEach((row, r) => {
    [...row].forEach((ch, x) => { if (ch === '#') out.push([x, H - 1 - r]); });
  });
  return out;
}

function normalize(cells) {
  const mx = Math.min(...cells.map((p) => p[0]));
  const my = Math.min(...cells.map((p) => p[1]));
  return cells.map(([a, b]) => [a - mx, b - my]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
}
const keyOf = (cells) => cells.map((p) => p.join(',')).join(' ');

// 回す・裏返すで出来る向き（同じ物は1つ）
export function orientations(cells, { flip = true } = {}) {
  const seen = new Map();
  for (let r = 0; r < (flip ? 8 : 4); r++) {
    const c = normalize(cells.map(([x, y]) => {
      let a = x, b = y;
      for (let i = 0; i < (r & 3); i++) [a, b] = [b, -a];
      if (r & 4) a = -a;
      return [a, b];
    }));
    const k = keyOf(c);
    if (!seen.has(k)) seen.set(k, c);
  }
  return [...seen.values()];
}

// 盤の上の全部の置き方（マスク）。向きは回す・裏返す込み
export function placements(cells, opts) {
  const out = new Set();
  for (const o of orientations(cells, opts)) {
    const W = Math.max(...o.map((p) => p[0])) + 1, H = Math.max(...o.map((p) => p[1])) + 1;
    for (let ox = 0; ox + W <= N; ox++) {
      for (let oy = 0; oy + H <= N; oy++) {
        let m = 0;
        for (const [a, b] of o) m |= bit(idx(ox + a, oy + b));
        out.add(m);
      }
    }
  }
  return [...out].sort((a, b) => a - b);
}

// 形の印：置き方の一覧と、マスごとの「そのマスを含む置き方」
export function makeShape(art) {
  const cells = cellsFromArt(art);
  const all = placements(cells);
  const byCell = Array.from({ length: CELLS }, () => []);
  for (const m of all) for (const i of cellsOf(m)) byCell[i].push(m);
  return { cells, size: cells.length, all, byCell };
}

// かけら（効果マス）を (ax, ay) を左下にして、向き r で置いたときのマス。盤の外に出るなら null
export function pieceCells(cells, r, ax, ay) {
  const os = orientations(cells, { flip: false });
  const o = os[((r % os.length) + os.length) % os.length];
  const out = [];
  for (const [a, b] of o) {
    const x = ax + a, y = ay + b;
    if (x < 0 || y < 0 || x >= N || y >= N) return null;
    out.push(idx(x, y));
  }
  return out;
}

// 狙いの言葉 → マスク。pos は狙いを決める時に自分がいたマス
export function aimMask(at, pos) {
  const px = xOf(pos), py = yOf(pos);
  const row = (y) => { let m = 0; for (let x = 0; x < N; x++) m |= bit(idx(x, y)); return m; };
  const col = (x) => { let m = 0; for (let y = 0; y < N; y++) m |= bit(idx(x, y)); return m; };
  const [kind, arg] = at.split(':');
  switch (kind) {
    case 'row': return arg.split(',').reduce((m, v) => m | row(Number(v)), 0);
    case 'col': return arg.split(',').reduce((m, v) => m | col(Number(v)), 0);
    case 'prow': return row(py);
    case 'pcol': return col(px);
    case 'plus': return row(py) | col(px);
    case 'around': {
      let m = 0;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const x = px + dx, y = py + dy;
        if (x >= 0 && y >= 0 && x < N && y < N) m |= bit(idx(x, y));
      }
      return m;
    }
    case 'here': return bit(pos);
    case 'ring': return row(0) | row(N - 1) | col(0) | col(N - 1);
    case 'center': {
      let m = 0;
      for (let x = 1; x <= 3; x++) for (let y = 1; y <= 3; y++) m |= bit(idx(x, y));
      return m;
    }
    case 'corners': return bit(0) | bit(N - 1) | bit(CELLS - N) | bit(CELLS - 1);
    case 'checker': {
      let m = 0;
      for (let i = 0; i < CELLS; i++) if ((xOf(i) + yOf(i)) % 2 === Number(arg || 0)) m |= bit(i);
      return m;
    }
    case 'cells': return arg.split(',').reduce((m, v) => m | bit(Number(v)), 0);
    case 'half': {
      // 自分のいる側（左右）。端の2列にいるときはその2列、真ん中の列にいるときは左の3列。
      // どこからでも2歩で外に出られる（3列だと端から3歩かかり、待つ手が2だとよけられなかった）
      let m = 0;
      const lo = px <= 1 ? 0 : px >= 3 ? 3 : 0;
      const hi = px <= 1 ? 1 : px >= 3 ? 4 : 2;
      for (let i = 0; i < CELLS; i++) if (xOf(i) >= lo && xOf(i) <= hi) m |= bit(i);
      return m;
    }
    default: throw new Error('unknown aim: ' + at);
  }
}
