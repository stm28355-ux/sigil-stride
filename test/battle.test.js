import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, act, run, castOption, legalActions } from '../src/core/battle.js';
import { reach } from '../src/core/reach.js';
import { idx, bit, popcount, CELLS } from '../src/core/board.js';
import { ENEMIES } from '../src/data/enemies.js';

// 練習用の敵（テストのためだけに足す。何もしないで長く待つ）
ENEMIES._dummy = { name: '的', hp: 999, look: 'slime', cycle: [{ wait: 999, fx: [{ k: 'hit', dmg: 1 }] }] };
ENEMIES._row = { name: '横', hp: 999, look: 'slime', cycle: [{ wait: 2, fx: [{ k: 'area', at: 'row:0', dmg: 5 }] }, { wait: 99, fx: [{ k: 'hit', dmg: 0 }] }] };

const tilesWith = (list) => {
  const t = Array(CELLS).fill(null);
  for (const [i, tile] of list) t[i] = tile;
  return t;
};

test('ユーザーの例：(1,1)→(1,2)→(1,3)→(2,3)→(2,2)→(3,2) で逆さのT字が放てる（余り1）', () => {
  let s = createBattle({ enemies: ['_dummy'], skills: ['hammer'], start: idx(0, 0) });
  s = run(s, 'DDWAW').s; // 右・右・上・左・上
  assert.equal(s.pos, idx(1, 2));
  assert.equal(popcount(s.paint), 6);
  const o = castOption(s, 0);
  assert.ok(o, '放てる');
  assert.equal(o.left, 1);
  assert.equal(o.dmg, Math.round(28 * 1.05));
  const after = act(s, '1').s;
  assert.equal(after.enemies[0].hp, 999 - o.dmg);
  assert.equal(after.paint, bit(after.pos), '放つと今いるマスだけ残る');
  assert.equal(after.turn, s.turn, '放つのは手を使わない');
});

test('形の上に立っていないと放てない', () => {
  let s = createBattle({ enemies: ['_dummy'], skills: ['thrust'], start: idx(0, 0) });
  s = run(s, 'DDW').s; // 3マスの棒はできたが、今いるのは棒の外
  assert.equal(castOption(s, 0), null);
  s = act(s, 'S').s; // 棒の端に戻る
  assert.ok(castOption(s, 0));
});

test('力の効果マスは足し算、余りは +5%', () => {
  const tiles = tilesWith([[idx(1, 0), { t: 'power', v: 0.5 }], [idx(2, 0), { t: 'power', v: 0.5 }]]);
  let s = createBattle({ enemies: ['_dummy'], skills: ['thrust'], start: idx(0, 0), tiles });
  s = run(s, 'DD').s;
  assert.equal(castOption(s, 0).dmg, 12); // 6 × (1+1.0)
  let s2 = createBattle({ enemies: ['_dummy'], skills: ['thrust'], start: idx(0, 1), tiles });
  s2 = run(s2, 'SDD').s; // 余り1
  assert.equal(castOption(s2, 0).left, 1);
  assert.equal(castOption(s2, 0).dmg, Math.round(6 * 2 * 1.05));
});

test('置き方は一番強い物を選ぶ', () => {
  const tiles = tilesWith([[idx(2, 1), { t: 'power', v: 0.8 }]]);
  let s = createBattle({ enemies: ['_dummy'], skills: ['thrust'], start: idx(2, 2), tiles });
  s = run(s, 'ADDASWWS').s; // 十字に塗って真ん中へ。横の棒（力なし）と縦の棒（力あり）の両方が入る
  assert.equal(s.pos, idx(2, 2));
  const o = castOption(s, 0);
  assert.ok(o.mask & bit(idx(2, 1)), '力の入る縦を選ぶ');
  assert.equal(o.dmg, Math.round(6 * 1.8 * 1.1));
});

test('範囲攻撃：よけても色は消える、当たると全部消えてダメージ', () => {
  // よける：下の行を塗ってから上へ
  let s = createBattle({ enemies: ['_row'], skills: ['thrust'], start: idx(0, 1) });
  s = act(s, 'S').s; // (0,0) を塗る。残り1
  s = act(s, 'W').s; // 上へ戻る。攻撃が来る（下の行）
  assert.equal(s.stats.areas, 1);
  assert.equal(s.stats.areaHits, 0);
  assert.equal(s.paint & bit(idx(0, 0)), 0, '下の行の色は消えた');
  assert.equal(s.hp, 40);
  // 当たる
  let t = createBattle({ enemies: ['_row'], skills: ['thrust'], start: idx(0, 1) });
  t = act(t, 'D').s; // (1,1)
  t = act(t, 'S').s; // (1,0) 下の行で受ける
  assert.equal(t.stats.areaHits, 1);
  assert.equal(t.hp, 35);
  assert.equal(t.paint, bit(t.pos), '色は今いるマスだけ');
});

test('敵の残りの手は動くたびに減り、放っても減らない', () => {
  let s = createBattle({ enemies: ['slime'], skills: ['thrust'], start: idx(0, 0) });
  assert.equal(s.enemies[0].cd, 3);
  s = act(s, 'D').s;
  assert.equal(s.enemies[0].cd, 2);
  s = act(s, 'D').s;
  s = act(s, '1').s;
  assert.equal(s.enemies[0].cd, 1);
  s = act(s, 'W').s; // 打つ 4
  assert.equal(s.hp, 36);
  assert.equal(s.enemies[0].ai, 1);
  assert.equal(s.enemies[0].cd, 3);
  assert.ok(s.enemies[0].aims[0], '次の範囲の狙いが決まっている');
});

test('炎と岩', () => {
  ENEMIES._fire = { name: '火', hp: 999, look: 'slime', cycle: [{ wait: 1, fx: [{ k: 'fire', at: 'col:1', life: 3 }, { k: 'rock', at: 'cells:3', life: 3 }] }, { wait: 99, fx: [{ k: 'hit', dmg: 0 }] }] };
  let s = createBattle({ enemies: ['_fire'], skills: ['thrust'], start: idx(0, 0) });
  s = act(s, 'W').s; // 炎と岩が置かれる
  assert.equal(s.fire[idx(1, 2)], 3);
  assert.equal(s.rock[3], 3);
  s = act(s, 'D').s; // 炎に入る
  assert.equal(s.hp, 37);
  assert.equal(s.stats.fireSteps, 1);
  let t = createBattle({ enemies: ['_fire'], skills: ['thrust'], start: idx(2, 0) });
  t = act(t, 'W').s;
  t = act(t, 'S').s;
  assert.equal(act(t, 'D').ok, false, '岩には入れない');
});

test('癒の効果マスは形に入ったときに回復（歩いただけでは回復しない）', () => {
  const tiles = tilesWith([[idx(1, 0), { t: 'mend', v: 3 }]]);
  let s = createBattle({ enemies: ['_dummy'], skills: ['thrust'], start: idx(0, 0), tiles, hp: 30 });
  s = run(s, 'DD').s;
  assert.equal(s.hp, 30, '塗っただけでは回復しない');
  assert.equal(castOption(s, 0).heal, 3);
  s = act(s, '1').s;
  assert.equal(s.hp, 33);
});

test('鎌は敵の盾を通す', () => {
  ENEMIES._guarded = { name: '盾', hp: 99, look: 'slime', cycle: [{ wait: 999, fx: [{ k: 'hit', dmg: 1 }] }] };
  let s = createBattle({ enemies: ['_guarded'], skills: ['scythe', 'hook'], start: idx(0, 2) });
  s.enemies[0].block = 10;
  s = run(s, 'DSSD').s;
  const r = act(s, '1');
  assert.ok(r.ok);
  assert.equal(r.s.enemies[0].block, 10);
  assert.equal(r.s.enemies[0].hp, 99 - castOption(s, 0).dmg);
});

test('決まりの切り替え：塗ったマスは通れない・払う', () => {
  let s = createBattle({ enemies: ['_dummy'], skills: ['thrust'], start: idx(0, 0), rules: { blockPainted: true, sweepHeal: 0.5 }, hp: 30 });
  s = act(s, 'D').s;
  assert.equal(act(s, 'A').ok, false, '塗ったマスに戻れない');
  s = run(s, 'DW').s; // 4マス塗った
  const r = act(s, '_');
  assert.ok(r.ok);
  assert.equal(r.s.paint, bit(r.s.pos));
  assert.equal(r.s.hp, 31, '3マス払って 1 回復');
  assert.equal(r.s.turn, s.turn + 1, '払うのは1手');
});

test('盾は上限まで、ダメージを先に受け、敵が動いた手の終わりに消える', () => {
  let s = createBattle({ enemies: ['slime'], skills: ['wall'], start: idx(0, 0), rules: { startBlock: 20 } });
  assert.equal(s.block, 15);
  s = run(s, 'DW').s;
  assert.equal(s.block, 15, '敵が動かない手では残る');
  const r = act(s, 'A'); // 3手目で打つ 4
  assert.equal(r.s.hp, 40);
  assert.equal(r.s.block, 0, '残りの 11 は消える');
  assert.ok(r.ev.some((e) => e.t === 'blockfade' && e.amt === 11));
});

test('HP は 0 より下がらず、受けた数ははみ出しを数えない', () => {
  ENEMIES._big = { name: '大', hp: 99, look: 'slime', cycle: [{ wait: 1, fx: [{ k: 'hit', dmg: 50 }] }] };
  const t = act(createBattle({ enemies: ['_big'], skills: ['thrust'], hp: 10 }), 'W').s;
  assert.equal(t.hp, 0);
  assert.equal(t.stats.taken, 10);
});

test('同じ行動の文字列は、いつも同じ結果（再現できる）', () => {
  const play = () => run(createBattle({ enemies: ['warden'], skills: ['thrust', 'hook', 'bolt'] }), 'WWDSSA1DDW2AAS3WDDSA1').s;
  assert.deepEqual(play(), play());
});

test('「あと何手」：今放てるなら 0、作れる最少の歩数', () => {
  let s = createBattle({ enemies: ['_dummy'], skills: ['thrust', 'hook'], start: idx(2, 2) });
  const r0 = reach(s);
  assert.equal(r0[0].d, 2);
  assert.equal(r0[1].d, 3);
  s = run(s, 'DD').s;
  assert.equal(reach(s)[0].d, 0);
});

test('勝ち負けと、終わったら動けない', () => {
  ENEMIES._weak = { name: '弱', hp: 5, look: 'slime', cycle: [{ wait: 9, fx: [{ k: 'hit', dmg: 1 }] }] };
  let s = createBattle({ enemies: ['_weak'], skills: ['thrust'], start: idx(0, 0) });
  s = run(s, 'DD1').s;
  assert.equal(s.over, 'win');
  assert.deepEqual(legalActions(s), []);
  ENEMIES._strong = { name: '強', hp: 99, look: 'slime', cycle: [{ wait: 1, fx: [{ k: 'hit', dmg: 50 }] }] };
  const t = act(createBattle({ enemies: ['_strong'], skills: ['thrust'] }), 'W').s;
  assert.equal(t.over, 'lose');
});

test('怒り：40手からダメージ2倍', () => {
  ENEMIES._late = { name: '遅', hp: 99, look: 'slime', cycle: [{ wait: 40, fx: [{ k: 'hit', dmg: 3 }] }] };
  let s = createBattle({ enemies: ['_late'], skills: ['thrust'], start: idx(0, 0) });
  for (let i = 0; i < 40; i++) s = act(s, i % 2 ? 'A' : 'D').s;
  assert.equal(s.hp, 34);
});
