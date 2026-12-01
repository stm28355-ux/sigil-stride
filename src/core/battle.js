// 1つの戦いの心臓部。act(状態, 行動) は新しい状態と出来事を返し、元の状態は変えない（純粋）。
// 行動は1文字：W A S D（動く）、1〜4（その札の技を放つ）、x y z（狙う敵 0〜2）、_（払う）。
import { CELLS, bit, popcount, cellsOf, step as neighbor, aimMask, makeShape, DIR_KEYS } from './board.js';
import { SKILLS } from '../data/skills.js';
import { ENEMIES } from '../data/enemies.js';

export const DEFAULT_RULES = {
  leftoverRate: 0.05, // 余り1マスごとの倍率
  blockPainted: false, // 塗ったマスは通れない
  sweep: false, // 払う（1手）が使える
  sweepHeal: 0, // 払ったマス1つあたりの回復（切り捨て）
  eraseOnArea: true, // よけても範囲のマスの色が消える
  rageTurn: 40, // この手から敵が怒る
  rageMul: 2, // 怒ったときのダメージの倍
  blockCap: 15, // 盾の上限
  fireDmg: 3, // 炎に入ったときのダメージ
  keepLeftover: false, // 余りが消えない
  foresight: 0, // 敵の行動が何手遅く来るか
  startBlock: 0, // 戦いの始めの盾
  enemyHp: 1, // 敵の HP の倍（挑戦）
  enemyDmg: 1, // 敵のダメージの倍（挑戦）
};

const TARGET_KEYS = ['x', 'y', 'z'];
export const ACTION_TARGET = TARGET_KEYS;

const shapeCache = new Map();
export function skillShape(id) {
  let s = shapeCache.get(id);
  if (!s) { s = makeShape(SKILLS[id].art); shapeCache.set(id, s); }
  return s;
}

export function createBattle({ enemies, skills, tiles, hp = 40, maxHp = 40, rules = {}, start = 12 }) {
  const r = { ...DEFAULT_RULES, ...rules };
  if (r.blockPainted) r.sweep = true; // 通れないなら、払わないと詰む
  const s = {
    turn: 0,
    pos: start,
    paint: bit(start),
    hp,
    maxHp,
    block: Math.min(r.startBlock, r.blockCap),
    tiles: tiles ? tiles.slice() : Array(CELLS).fill(null),
    fire: Array(CELLS).fill(0),
    rock: Array(CELLS).fill(0),
    skills: skills.slice(),
    rules: r,
    enemies: enemies.map((id) => {
      const d = ENEMIES[id];
      const hp = Math.round(d.hp * r.enemyHp);
      return { id, hp, maxHp: hp, block: 0, ai: 0, cd: d.cycle[0].wait + r.foresight, aims: [] };
    }),
    target: 0,
    over: null,
    stats: {
      dealt: 0, taken: 0, healed: 0, areas: 0, areaHits: 0, paintLost: 0,
      casts: {}, castCount: 0, leftover: 0, tileUses: 0, steps: 0, sweeps: 0, fireSteps: 0,
    },
  };
  for (const e of s.enemies) setAim(s, e);
  return s;
}

function setAim(s, e) {
  const act = ENEMIES[e.id].cycle[e.ai];
  e.aims = act.fx.map((f) => (f.at ? aimMask(f.at, s.pos) : 0));
}

function clone(s) {
  return {
    ...s,
    fire: s.fire.slice(),
    rock: s.rock.slice(),
    enemies: s.enemies.map((e) => ({ ...e })),
    stats: { ...s.stats, casts: { ...s.stats.casts } },
  };
}

export const currentAction = (e) => ENEMIES[e.id].cycle[e.ai];
export const isRage = (s) => s.turn >= s.rules.rageTurn;
// 敵のダメージの倍（怒り × 挑戦の階）。at は何手目の行動か（省くと今）
export const enemyMul = (s, at = s.turn) => (at >= s.rules.rageTurn ? s.rules.rageMul : 1) * s.rules.enemyDmg;

// ── 動けるか ──
export function canMove(s, d) {
  if (s.over) return false;
  const to = neighbor(s.pos, d);
  if (to < 0 || s.rock[to] > 0) return false;
  if (s.rules.blockPainted && (s.paint & bit(to))) return false;
  return true;
}
export const anyMove = (s) => DIR_KEYS.some((d) => canMove(s, d));
export const canSweep = (s) => !s.over && (s.rules.sweep || !anyMove(s));

// ── 技：今放てるか、放つと何が起きるか ──
export function castOption(s, slot) {
  const id = s.skills[slot];
  if (!id || s.over) return null;
  const sk = SKILLS[id], sh = skillShape(id);
  const left = popcount(s.paint) - sh.size;
  if (left < 0) return null;
  let best = null;
  for (const P of sh.byCell[s.pos]) {
    if ((s.paint & P) !== P) continue;
    const o = evaluate(s, sk, P, left);
    if (!best || o.score > best.score) best = o;
  }
  return best;
}

function evaluate(s, sk, P, left) {
  let power = 0, guard = 0, slow = 0, mend = 0, uses = 0;
  for (const i of cellsOf(P)) {
    const t = s.tiles[i];
    if (!t) continue;
    if (t.t === 'power') { power += t.v; uses++; }
    else if (t.t === 'guard') { guard += t.v; uses++; }
    else if (t.t === 'slow') { slow = 1; uses++; }
    else if (t.t === 'mend') { mend += t.v; uses++; }
  }
  const lm = 1 + s.rules.leftoverRate * left;
  const dmg = sk.dmg ? Math.round(sk.dmg * (1 + power) * lm) : 0;
  const block = Math.round((sk.block || 0) * lm) + guard;
  const heal = Math.round((sk.heal || 0) * lm) + mend;
  const delay = (sk.delay || 0) + slow;
  const alive = s.enemies.filter((e) => e.hp > 0).length;
  const score = dmg * (sk.all ? alive : 1) + block * 0.6 + Math.min(heal, s.maxHp - s.hp) * 0.8 + delay * 3; // 満タンなら回復は値にしない
  return { mask: P, left, dmg, block, heal, delay, all: !!sk.all, pierce: !!sk.pierce, power, uses, mul: lm, score };
}

// ── 1つの行動 ──
export function act(s, a) {
  const ev = [];
  let n = null;
  if (s.over) return { s, ev, ok: false };
  if (a === 'W' || a === 'A' || a === 'S' || a === 'D') n = doMove(s, a, ev);
  else if (a >= '1' && a <= '4') n = doCast(s, Number(a) - 1, ev);
  else if (TARGET_KEYS.includes(a)) n = doTarget(s, TARGET_KEYS.indexOf(a), ev);
  else if (a === '_') n = doSweep(s, ev);
  if (!n) return { s, ev: [{ t: 'blocked', a }], ok: false };
  return { s: n, ev, ok: true };
}

// 行動の文字列をまとめて流す（再現・テスト用）。通らない行動は飛ばして数える
export function run(s, actions) {
  let skipped = 0;
  const events = [];
  for (const a of actions) {
    const r = act(s, a);
    if (!r.ok) skipped++;
    s = r.s;
    events.push(...r.ev);
  }
  return { s, skipped, events };
}

function doMove(s, d, ev) {
  if (!canMove(s, d)) return null;
  const to = neighbor(s.pos, d);
  const n = clone(s);
  n.pos = to;
  n.turn++;
  n.stats.steps++;
  const fresh = !(n.paint & bit(to));
  n.paint |= bit(to);
  ev.push({ t: 'move', from: s.pos, to, fresh, paint: popcount(n.paint) });
  if (n.fire[to] > 0) { n.stats.fireSteps++; hurt(n, n.rules.fireDmg, ev, 'fire'); }
  endTurn(n, ev);
  return n;
}

function doSweep(s, ev) {
  if (!canSweep(s)) return null;
  const n = clone(s);
  const cnt = popcount(n.paint) - 1;
  n.paint = bit(n.pos);
  n.turn++;
  n.stats.sweeps++;
  ev.push({ t: 'sweep', cells: cnt });
  const h = Math.floor(cnt * n.rules.sweepHeal);
  if (h > 0) heal(n, h, ev, 'sweep');
  endTurn(n, ev);
  return n;
}

function doTarget(s, k, ev) {
  const e = s.enemies[k];
  if (!e || e.hp <= 0 || s.target === k) return null;
  const n = { ...s, target: k };
  ev.push({ t: 'target', e: k });
  return n;
}

function doCast(s, slot, ev) {
  const o = castOption(s, slot);
  if (!o) return null;
  const n = clone(s);
  const id = s.skills[slot];
  n.stats.casts[id] = (n.stats.casts[id] || 0) + 1;
  n.stats.castCount++;
  n.stats.leftover += o.left;
  n.stats.tileUses += o.uses;
  ev.push({ t: 'cast', slot, id, mask: o.mask, left: o.left, dmg: o.dmg, block: o.block, heal: o.heal, delay: o.delay, all: o.all, mul: o.mul, power: o.power });
  const tgt = n.enemies[n.target];
  if (o.dmg) {
    const list = o.all ? n.enemies.filter((e) => e.hp > 0) : [tgt];
    for (const e of list) damageEnemy(n, e, o.dmg, ev, o.pierce);
  }
  if (o.delay && tgt.hp > 0) {
    const cap = currentAction(tgt).wait + n.rules.foresight + 2;
    const before = tgt.cd;
    tgt.cd = Math.min(tgt.cd + o.delay, Math.max(cap, tgt.cd));
    if (tgt.cd > before) ev.push({ t: 'delay', e: n.target, by: tgt.cd - before });
  }
  if (o.block) {
    const before = n.block;
    n.block = Math.min(n.rules.blockCap, n.block + o.block);
    ev.push({ t: 'block', gain: n.block - before });
  }
  if (o.heal) heal(n, o.heal, ev, 'skill');
  n.paint = n.rules.keepLeftover ? ((n.paint & ~o.mask) | bit(n.pos)) : bit(n.pos);
  fixTarget(n);
  if (n.enemies.every((e) => e.hp <= 0)) { n.over = 'win'; ev.push({ t: 'win' }); }
  return n;
}

function fixTarget(n) {
  if (n.enemies[n.target] && n.enemies[n.target].hp > 0) return;
  const k = n.enemies.findIndex((e) => e.hp > 0);
  if (k >= 0) n.target = k;
}

function damageEnemy(n, e, dmg, ev, pierce = false) {
  const k = n.enemies.indexOf(e);
  const absorbed = pierce ? 0 : Math.min(e.block, dmg);
  e.block -= absorbed;
  const real = Math.min(dmg - absorbed, e.hp);
  e.hp -= dmg - absorbed;
  if (e.hp < 0) e.hp = 0;
  n.stats.dealt += real;
  ev.push({ t: 'dmg', e: k, dmg: dmg - absorbed, absorbed, dead: e.hp <= 0 });
}

function hurt(n, dmg, ev, src) {
  const absorbed = Math.min(n.block, dmg);
  n.block -= absorbed;
  const real = Math.min(dmg - absorbed, Math.max(0, n.hp));
  n.hp -= real;
  n.stats.taken += real;
  ev.push({ t: 'hurt', dmg: real, absorbed, src });
}

function heal(n, v, ev, src) {
  const real = Math.max(0, Math.min(v, n.maxHp - n.hp));
  n.hp += real;
  n.stats.healed += real;
  ev.push({ t: 'heal', amt: real, src });
}

function endTurn(n, ev) {
  if (n.hp <= 0) { n.over = 'lose'; ev.push({ t: 'lose' }); return; }
  for (let i = 0; i < CELLS; i++) {
    if (n.fire[i] > 0) n.fire[i]--;
    if (n.rock[i] > 0) n.rock[i]--;
  }
  let acted = false;
  for (let k = 0; k < n.enemies.length; k++) {
    const e = n.enemies[k];
    if (e.hp <= 0) continue;
    e.cd--;
    if (e.cd > 0) continue;
    acted = true;
    enemyAct(n, e, k, ev);
    if (n.hp <= 0) { n.over = 'lose'; ev.push({ t: 'lose' }); return; }
    const cyc = ENEMIES[e.id].cycle;
    e.ai = (e.ai + 1) % cyc.length;
    e.cd = cyc[e.ai].wait + n.rules.foresight;
    setAim(n, e);
  }
  // 盾は、敵が動いた手の終わりに消える（攻撃の直前に張る物。積んで受けなくなるのを防ぐ）
  if (acted && n.block > 0) {
    ev.push({ t: 'blockfade', amt: n.block });
    n.block = 0;
  }
}

function enemyAct(n, e, k, ev) {
  const act = currentAction(e);
  const mul = enemyMul(n);
  ev.push({ t: 'enemy', e: k });
  act.fx.forEach((f, j) => {
    const m = e.aims[j];
    switch (f.k) {
      case 'hit':
        hurt(n, Math.round(f.dmg * mul), ev, 'hit');
        break;
      case 'area': {
        n.stats.areas++;
        const onIt = (m & bit(n.pos)) !== 0;
        if (onIt) {
          n.stats.areaHits++;
          const lost = popcount(n.paint) - 1;
          n.stats.paintLost += lost;
          ev.push({ t: 'area', e: k, mask: m, hit: true, lost });
          hurt(n, Math.round(f.dmg * mul), ev, 'area');
          n.paint = bit(n.pos);
          ev.push({ t: 'break', lost });
        } else {
          const lost = n.rules.eraseOnArea ? popcount(n.paint & m) : 0;
          if (n.rules.eraseOnArea) n.paint &= ~m;
          n.stats.paintLost += lost;
          ev.push({ t: 'area', e: k, mask: m, hit: false, lost });
        }
        break;
      }
      case 'fire': {
        for (const i of cellsOf(m)) if (!n.rock[i]) n.fire[i] = f.life;
        ev.push({ t: 'fire', e: k, mask: m });
        if (m & bit(n.pos)) hurt(n, n.rules.fireDmg, ev, 'fire');
        break;
      }
      case 'rock': {
        let placed = 0;
        for (const i of cellsOf(m)) {
          if (i === n.pos) continue;
          n.rock[i] = f.life;
          n.fire[i] = 0;
          if (n.paint & bit(i)) { n.paint &= ~bit(i); n.stats.paintLost++; }
          placed |= bit(i);
        }
        ev.push({ t: 'rock', e: k, mask: placed });
        break;
      }
      case 'guard':
        e.block += f.block;
        ev.push({ t: 'eguard', e: k, gain: f.block });
        break;
      case 'heal': {
        const real = Math.min(f.amt, e.maxHp - e.hp);
        e.hp += real;
        ev.push({ t: 'eheal', e: k, amt: real });
        break;
      }
      default:
        throw new Error('unknown fx ' + f.k);
    }
  });
}

// 今の札で放てる物（UI・ボット用）
export function castOptions(s) {
  return s.skills.map((_, i) => castOption(s, i));
}

// 行動の候補（ボット用）。動く・放つ・払う
export function legalActions(s) {
  if (s.over) return [];
  const out = [];
  for (const d of DIR_KEYS) if (canMove(s, d)) out.push(d);
  s.skills.forEach((_, i) => { if (castOption(s, i)) out.push(String(i + 1)); });
  if (canSweep(s)) out.push('_');
  return out;
}
