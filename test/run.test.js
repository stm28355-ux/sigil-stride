import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createRun, chooseStart, chooseTile, place, placeCells, setLoadout, startBattle, finishBattle, currentEnemies, chooseSkill, chooseRelic,
  reroll, slots, battleRules, isBoss, chooseEncounter, normalizeSeed, seedNumber, buildOf, challengeSetup, unlockedLists,
  rewardOf, bestOf, setBest, migrateRun, canLearn,
} from '../src/core/run.js';
import { createBattle } from '../src/core/battle.js';
import { playBattle } from '../src/bots/bots.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { META_ORDER } from '../src/data/meta.js';

test('同じ種なら同じ候補（運はもらう物と戦いの候補だけ）', () => {
  assert.deepEqual(createRun('ABC123').offer, createRun('abc-123').offer, '種は大文字にそろえ、記号は捨てる');
  assert.deepEqual(createRun('ABC123').bosses, createRun('ABC123').bosses);
  assert.equal(normalizeSeed(' ab c!9 '), 'ABC9');
  assert.notEqual(seedNumber('A'), seedNumber('B'));
  const r = chooseStart(createRun('X'), 0);
  assert.equal(r.offer[0], 'power1', '最初の効果マスは力を1つ必ず');
});

test('始めの技を1つ選ぶ', () => {
  const r0 = createRun('S1');
  assert.equal(r0.phase, 'pickStart');
  assert.equal(r0.offer.length, 3);
  const r = chooseStart(r0, 1);
  assert.equal(r.pool.length, 5);
  assert.equal(r.pool[4], r0.offer[1]);
  assert.equal(r.phase, 'pickTile');
});

test('置く：回して置ける・外は置けない・上書き。置いたら戦いの候補が2つ', () => {
  let r = chooseTile(chooseStart(createRun('P'), 0), 0);
  assert.equal(r.phase, 'place');
  assert.equal(place(r, 0, 5, 0).phase, 'place', '外には置けない');
  r = place(r, 0, 2, 2);
  assert.equal(r.tiles[12].t, 'power');
  assert.equal(r.phase, 'loadout');
  assert.equal(r.choices.length, 2);
  assert.notEqual(r.choices[0], r.choices[1]);
  const b = chooseEncounter(r, 1);
  assert.deepEqual(currentEnemies(b), CHAPTERS[0].pool[r.choices[1]]);
});

test('引き直しは1回', () => {
  const r = createRun('R');
  const a = reroll(r);
  assert.equal(a.rerolls, 0);
  assert.equal(reroll(a), a);
});

function playRun(seed, bot = 'lookahead') {
  let r = createRun(seed);
  let guard = 0;
  while (!['end', 'over'].includes(r.phase) && guard++ < 200) {
    if (r.phase === 'pickStart') r = chooseStart(r, 0);
    else if (r.phase === 'pickTile') r = chooseTile(r, 0);
    else if (r.phase === 'place') {
      let done = false;
      for (const [x, y] of [[2, 2], [1, 2], [2, 1], [1, 1], [0, 0]]) {
        for (let rot = 0; rot < 4 && !done; rot++) if (placeCells(r, rot, x, y)) { r = place(r, rot, x, y); done = true; }
        if (done) break;
      }
    } else if (r.phase === 'loadout') r = startBattle(setLoadout(r, r.pool.slice(-slots(r))));
    else if (r.phase === 'battle') {
      const b = createBattle({ enemies: currentEnemies(r), skills: r.loadout, tiles: r.tiles, hp: r.hp, maxHp: r.maxHp, rules: battleRules(r) });
      r = finishBattle(r, playBattle(b, bot).s);
    } else if (r.phase === 'pickSkill') r = chooseSkill(r, 0);
    else if (r.phase === 'pickRelic') r = chooseRelic(r, 0);
  }
  return r;
}

test('冒険は3章で終わる（先読みのボットで、どこかの種で最後まで）', () => {
  let cleared = null;
  for (const seed of Array.from({ length: 16 }, (_, i) => 'T' + (i + 1))) {
    const r = playRun(seed);
    assert.ok(['end', 'over'].includes(r.phase));
    if (r.phase === 'end') { cleared = r; break; }
  }
  assert.ok(cleared, 'どれかは最後まで行ける');
  assert.equal(cleared.result, 'clear');
  assert.equal(cleared.won, CHAPTERS.length * 4);
  assert.equal(cleared.relics.length, CHAPTERS.length - 1);
  assert.equal(cleared.pool.length, 5 + CHAPTERS.length - 1);
});

test('負けたら終わり', () => {
  let r = startBattle(place(chooseTile(chooseStart(createRun('L'), 0), 0), 0, 2, 2));
  r = finishBattle(r, { over: 'lose', hp: 0 });
  assert.equal(r.phase, 'over');
});

test('ボスは章の2体から種で決まる', () => {
  const r = { ...createRun('B'), step: 3, chapter: 0 };
  assert.ok(isBoss(r));
  assert.deepEqual(currentEnemies(r), CHAPTERS[0].bosses[r.bosses[0]]);
});

test('解禁は決まった順に増える', () => {
  const a = unlockedLists(0), b = unlockedLists(META_ORDER.length);
  assert.equal(b.skills.length + b.relics.length - a.skills.length - a.relics.length, META_ORDER.length);
  assert.ok(createRun('U', { unlocked: 1 }).unSkills.includes(META_ORDER[0].id));
});

test('挑戦：階が上がると敵が強くなる', () => {
  const build = { tiles: Array(25).fill(null), pool: ['thrust', 'hook', 'wall', 'bolt'], relics: ['tome'], maxHp: 50 };
  const s1 = createBattle(challengeSetup(build, 1, build.pool));
  const s3 = createBattle(challengeSetup(build, 3, build.pool));
  assert.equal(s1.skills.length, 4, '四の書で4つ');
  assert.ok(s3.enemies[0].maxHp > s1.enemies[0].maxHp);
  assert.equal(s1.hp, 50);
  assert.ok(buildOf(createRun('Q')).tiles.length === 25);
});

// 置けるまで進める（真ん中から）
function toLoadoutFrom(r) {
  r = chooseTile(r, 0);
  for (let rot = 0; rot < 4; rot++) if (placeCells(r, rot, 2, 2)) return place(r, rot, 2, 2);
  return place(r, 0, 0, 0);
}

test('戦いの候補は、やさしい方（技なし）とむずかしい方（技を1つ覚える）', () => {
  for (const seed of ['T1', 'T2', 'T3', 'T4']) {
    const r = toLoadoutFrom(chooseStart(createRun(seed), 0));
    assert.equal(r.phase, 'loadout');
    const ch = CHAPTERS[0];
    assert.deepEqual(r.choices.map((i) => ch.tier[i]), [1, 2], '番号 0 がやさしい方、1 がむずかしい方');
    assert.equal(rewardOf(r, 0).skill, undefined);
    assert.equal(rewardOf(r, 1).skill, true);
  }
});

test('むずかしい方に勝つと、技を1つ覚えてから効果マスを選ぶ', () => {
  let r = toLoadoutFrom(chooseStart(createRun('T5'), 0));
  r = startBattle(setLoadout(chooseEncounter(r, 1), r.pool.slice(0, 3)));
  const win = { over: 'win', hp: 30 };
  const n = finishBattle(r, win);
  assert.equal(n.phase, 'pickSkill');
  assert.equal(n.bonusSkill, true);
  const k = n.pool.length;
  const m = chooseSkill(n, 0);
  assert.equal(m.pool.length, k + 1);
  assert.equal(m.phase, 'pickTile', '秘宝ではなく効果マスへ');
  assert.equal(m.chapter, 0);
  // やさしい方は、そのまま効果マス
  let e = toLoadoutFrom(chooseStart(createRun('T5'), 0));
  e = finishBattle(startBattle(setLoadout(chooseEncounter(e, 0), e.pool.slice(0, 3))), win);
  assert.equal(e.phase, 'pickTile');
});

test('挑戦：相手を選べ、最高の階は相手ごと（前の床の best は影の印の分）', () => {
  const b = { seedText: 'A', tiles: Array(25).fill(null), pool: ['thrust', 'hook', 'wall', 'bolt'], relics: [], maxHp: 50, best: 3 };
  assert.equal(bestOf(b, 'sigilshade'), 3);
  assert.equal(bestOf(b, 'colossus'), 0);
  setBest(b, 'colossus', 2);
  assert.equal(bestOf(b, 'colossus'), 2);
  assert.equal(bestOf(b, 'sigilshade'), 3);
  assert.deepEqual(challengeSetup(b, 1, ['thrust'], {}, 'colossus').enemies, ['colossus']);
});

test('覚える技が残っていなければ、むずかしい方の報酬は効果マス2つ（札にもそう出る）', () => {
  let r = toLoadoutFrom(chooseStart(createRun('T6'), 0));
  r = { ...r, unSkills: r.pool.slice() }; // 覚える技を全部覚えた形
  assert.equal(canLearn(r), false);
  const rw = rewardOf(r, 1);
  assert.equal(rw.skill, false);
  assert.equal(rw.tiles, 2);
  let n = finishBattle(startBattle(setLoadout(chooseEncounter(r, 1), r.pool.slice(0, 3))), { over: 'win', hp: 30 });
  assert.equal(n.phase, 'pickTile');
  assert.equal(n.bonus, 1);
  n = toLoadoutFrom(n);
  assert.equal(n.phase, 'pickTile', '2つ目の効果マス');
  n = toLoadoutFrom(n);
  assert.equal(n.phase, 'loadout');
});

test('0.4 の保存（v2）は、戦いの候補を今の並びに移す', () => {
  const old = { v: 2, chapter: 0, step: 1, choices: [2, 3], used: [4], unSkills: [], pool: [] };
  const n = migrateRun(old);
  assert.equal(n.v, 3);
  const ch = CHAPTERS[0];
  assert.deepEqual(n.choices.map((i) => ch.pool[i]), [['golem', 'bat'], ['shroom']]);
  assert.deepEqual(n.used.map((i) => ch.pool[i]), [['slime', 'bat']]);
  const c3 = migrateRun({ v: 2, chapter: 2, step: 0, choices: [4, 0], used: [], unSkills: [], pool: [] });
  assert.deepEqual(c3.choices.map((i) => CHAPTERS[2].pool[i]), [['mirror', 'bat'], ['mirror']], '無くなった鏡の兵＋鬼火は、鏡の兵＋羽虫へ');
  assert.equal(migrateRun({ v: 3, chapter: 0 }).v, 3);
});
