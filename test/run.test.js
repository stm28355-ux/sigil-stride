import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, chooseTile, place, placeCells, setLoadout, startBattle, finishBattle, currentEnemies, chooseSkill, chooseRelic, reroll, slots, battleRules, isBoss } from '../src/core/run.js';
import { createBattle } from '../src/core/battle.js';
import { playBattle } from '../src/bots/bots.js';
import { CHAPTERS } from '../src/data/chapters.js';

test('同じ種なら同じ候補（運はもらう物の候補だけ）', () => {
  assert.deepEqual(createRun(42).offer, createRun(42).offer);
  assert.equal(createRun(42).offer[0], 'power1', '最初は力を1つ必ず');
});

test('置く：回して置ける・外は置けない・上書き', () => {
  let r = chooseTile(createRun(1), 0);
  assert.equal(r.phase, 'place');
  assert.equal(place(r, 0, 5, 0).phase, 'place', '外には置けない');
  r = place(r, 0, 2, 2);
  assert.equal(r.tiles[12].t, 'power');
  assert.equal(r.phase, 'loadout');
});

test('引き直しは1回', () => {
  const r = createRun(3);
  const a = reroll(r);
  assert.equal(a.rerolls, 0);
  assert.equal(reroll(a), a);
});

test('冒険を最後（試作の終わり）まで通せる：人らしいボット', () => {
  let r = createRun(7);
  let guard = 0;
  while (!['end', 'over'].includes(r.phase) && guard++ < 100) {
    if (r.phase === 'pickTile') r = chooseTile(r, 0);
    else if (r.phase === 'place') {
      // 真ん中に近い、置ける所
      let done = false;
      for (const [x, y] of [[2, 2], [1, 2], [2, 1], [1, 1], [0, 0]]) {
        for (let rot = 0; rot < 4 && !done; rot++) if (placeCells(r, rot, x, y)) { r = place(r, rot, x, y); done = true; }
        if (done) break;
      }
    } else if (r.phase === 'loadout') r = startBattle(setLoadout(r, r.pool.slice(0, slots(r))));
    else if (r.phase === 'battle') {
      const b = createBattle({ enemies: currentEnemies(r), skills: r.loadout, tiles: r.tiles, hp: r.hp, maxHp: r.maxHp, rules: battleRules(r) });
      r = finishBattle(r, playBattle(b, 'lookahead').s);
    } else if (r.phase === 'pickSkill') r = chooseSkill(r, 0);
    else if (r.phase === 'pickRelic') r = chooseRelic(r, 0);
  }
  assert.equal(r.phase, 'end', '試作の終わりまで行けた（HP ' + r.hp + '）');
  assert.equal(r.pool.length, 5);
  assert.equal(r.relics.length, 1);
  assert.equal(r.won, CHAPTERS[0].battles.length + 1 + CHAPTERS[1].battles.length);
});

test('負けたら終わり', () => {
  let r = startBattle(place(chooseTile(createRun(1), 0), 0, 2, 2));
  r = finishBattle(r, { over: 'lose', hp: 0 });
  assert.equal(r.phase, 'over');
});

test('ボスかどうか', () => {
  const r = { ...createRun(1), step: 3, chapter: 0 };
  assert.ok(isBoss(r));
  assert.deepEqual(currentEnemies(r), ['warden']);
});
