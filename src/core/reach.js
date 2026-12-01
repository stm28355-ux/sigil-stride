// 「あと何手で放てるか」を数える。敵の動きは見ない（岩と決まりの「通れない」だけ見る）。
// 状態は（今いるマス, 塗り）の組。同じ組は1回だけ調べる。
import { bit, step as neighbor, DIR_KEYS } from './board.js';
import { castOption } from './battle.js';

// 返り値：札ごとに { d, first, opt } または null（maxD 手以内では無理）
//   d = 最少の歩数（0 なら今放てる）、first = 最初の1歩、opt = その時の放ち方（一番強い物）
export function reach(s, maxD = 6) {
  const k = s.skills.length;
  const res = Array(k).fill(null);
  let left = k;
  const probe = { ...s };
  const check = (pos, paint, first, d) => {
    probe.pos = pos;
    probe.paint = paint;
    for (let i = 0; i < k; i++) {
      if (res[i] && res[i].d < d) continue;
      const o = castOption(probe, i);
      if (!o) continue;
      if (!res[i]) { res[i] = { d, first, opt: o }; left--; }
      else if (o.score > res[i].opt.score) res[i] = { d, first, opt: o };
    }
  };
  check(s.pos, s.paint, null, 0);
  if (left === 0 || s.over) return res;
  const seen = new Set([s.pos * 33554432 + s.paint]);
  let frontier = [[s.pos, s.paint, null]];
  for (let d = 1; d <= maxD && left > 0 && frontier.length; d++) {
    const next = [];
    for (const [p, m, f] of frontier) {
      for (const dir of DIR_KEYS) {
        const t = neighbor(p, dir);
        if (t < 0 || s.rock[t] > 0) continue;
        if (s.rules.blockPainted && (m & bit(t))) continue;
        const nm = m | bit(t);
        const key = t * 33554432 + nm;
        if (seen.has(key)) continue;
        seen.add(key);
        next.push([t, nm, f || dir]);
      }
    }
    for (const [p, m, f] of next) check(p, m, f, d);
    frontier = next;
  }
  return res;
}
