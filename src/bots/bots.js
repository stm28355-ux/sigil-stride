// ボット：人の代わりに遊ぶ。どれも act() だけを使い、心臓部と同じ決まりで動く。
//   random    でたらめに歩く。放てたら一番強い技をすぐ放つ
//   greedy    素直：放てたらすぐ放つ。攻撃は見ない。一番早くできる強い技へ歩く
//   careful   人らしい：1手先を試し、攻撃の来るマスと色が消えるのをよける。少し待てば大きい技なら待つ
//   lookahead 先読み：3手先まで全部試す
import { act, castOptions, canMove, canSweep, legalActions } from '../core/battle.js';
import { reach } from '../core/reach.js';
import { DIR_KEYS, bit } from '../core/board.js';
import { ENEMIES } from '../data/enemies.js';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bestCastNow(s) {
  let slot = -1, opt = null;
  castOptions(s).forEach((o, i) => { if (o && (!opt || o.score > opt.score)) { opt = o; slot = i; } });
  return slot >= 0 ? { slot, opt } : null;
}

const moves = (s) => DIR_KEYS.filter((d) => canMove(s, d));

// 狙い：HP の一番少ない敵（倒しきって数を減らす）
function retarget(s) {
  let k = -1;
  s.enemies.forEach((e, i) => { if (e.hp > 0 && (k < 0 || e.hp < s.enemies[k].hp)) k = i; });
  return k >= 0 && k !== s.target ? 'xyz'[k] : null;
}

// 次の1歩のあとに来る物：範囲のマスとよけられないダメージ
export function imminent(s) {
  let area = 0, hit = 0;
  for (const e of s.enemies) {
    if (e.hp <= 0 || e.cd !== 1) continue;
    const act0 = ENEMIES[e.id].cycle[e.ai];
    act0.fx.forEach((f, j) => {
      if (f.k === 'area' || f.k === 'fire' || f.k === 'rock') area |= e.aims[j];
      if (f.k === 'hit') hit += f.dmg;
    });
  }
  return { area, hit };
}

function progress(s, maxD) {
  let p = 0;
  for (const x of reach(s, maxD)) if (x) p = Math.max(p, x.opt.score / (x.d + 1));
  return p;
}

export const BOTS = {
  random(s, r) {
    const t = retarget(s); if (t) return t;
    const now = bestCastNow(s);
    if (now) return String(now.slot + 1);
    const m = moves(s);
    if (!m.length) return '_';
    return m[Math.floor(r() * m.length)];
  },

  greedy(s) {
    const t = retarget(s); if (t) return t;
    const now = bestCastNow(s);
    if (now) return String(now.slot + 1);
    let best = null;
    for (const x of reach(s, 6)) {
      if (!x || !x.first) continue;
      const v = x.opt.score / x.d;
      if (!best || v > best.v) best = { v, a: x.first };
    }
    if (best) return best.a;
    const m = moves(s);
    if (m.length) return m[0];
    return '_';
  },

  careful(s) {
    const t = retarget(s); if (t) return t;
    const now = bestCastNow(s);
    const danger = imminent(s);
    if (now) {
      const soon = reach(s, 2);
      const better = soon.some((x) => x && x.d > 0 && x.opt.score > now.opt.score * 1.6);
      const threat = (danger.area & s.paint) !== 0 || danger.hit > 0;
      if (!better || threat) return String(now.slot + 1);
    }
    let best = null;
    const opts = moves(s);
    if (canSweep(s) && s.rules.sweep) opts.push('_');
    for (const a of opts) {
      const n = act(s, a).s;
      let v = 0;
      v -= (n.stats.taken - s.stats.taken) * 4;
      v -= (n.stats.paintLost - s.stats.paintLost) * 0.7;
      if (n.over === 'lose') v -= 1000;
      v += progress(n, 4);
      if (imminent(n).area & bit(n.pos)) v -= 3;
      if (a === '_') v -= 2;
      if (!best || v > best.v) best = { v, a };
    }
    return best ? best.a : '_';
  },

  lookahead(s) {
    const t = retarget(s); if (t) return t;
    const root = s;
    const leaf = (n) => {
      let v = (n.stats.dealt - root.stats.dealt) - (n.stats.taken - root.stats.taken) * 2.5;
      v += (n.block - root.block) * 0.3 - (n.stats.paintLost - root.stats.paintLost) * 0.3;
      if (n.over === 'win') v += 500 - n.turn;
      if (n.over === 'lose') v -= 1000;
      if (!n.over) v += progress(n, 3) * 0.8;
      return v;
    };
    const search = (n, depth) => {
      if (depth === 0 || n.over) return { v: leaf(n), a: null };
      let best = null;
      const prefixes = [null];
      castOptions(n).forEach((o, i) => { if (o) prefixes.push(String(i + 1)); });
      for (const p of prefixes) {
        const n1 = p ? act(n, p).s : n;
        if (n1.over) {
          const v = leaf(n1);
          if (!best || v > best.v) best = { v, a: p };
          continue;
        }
        const ms = moves(n1);
        if (n1.rules.sweep || !ms.length) ms.push('_');
        for (const m of ms) {
          const n2 = act(n1, m).s;
          const v = search(n2, depth - 1).v;
          if (!best || v > best.v) best = { v, a: p || m };
        }
      }
      return best;
    };
    return search(s, 3).a || legalActions(s)[0] || '_';
  },
};

// 1戦を最後まで遊ぶ。返り値は終わりの状態と行動の文字列
export function playBattle(s, bot, { seed = 1, maxSteps = 200 } = {}) {
  const r = rng(seed);
  let log = '';
  for (let i = 0; i < maxSteps && !s.over; i++) {
    const a = BOTS[bot](s, r);
    const res = act(s, a);
    if (!res.ok) {
      // 通らない行動を返したら、通る物に替える（ボットの間違いで止まらないように）
      const legal = legalActions(s);
      if (!legal.length) break;
      const b = legal[0];
      s = act(s, b).s;
      log += b;
      continue;
    }
    s = res.s;
    log += a;
  }
  return { s, log };
}
