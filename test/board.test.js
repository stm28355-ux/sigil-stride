import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeShape, placements, cellsFromArt, aimMask, popcount, idx, pieceCells, bit } from '../src/core/board.js';
import { SKILLS } from '../src/data/skills.js';
import { PIECES } from '../src/data/tiles.js';
import { reach } from '../src/core/reach.js';
import { createBattle } from '../src/core/battle.js';

test('置き方の数（企画の計算と同じ）', () => {
  const n = (art) => placements(cellsFromArt(art)).length;
  assert.equal(n(['###']), 30);
  assert.equal(n(['#.', '##']), 64);
  assert.equal(n(['####']), 20);
  assert.equal(n(['##', '##']), 16);
  assert.equal(n(['#..', '###']), 96);
  assert.equal(n(['.##', '##.']), 48);
  assert.equal(n(['#####']), 10);
  assert.equal(n(['###', '.#.']), 48);
});

test('形の大きさとマスごとの置き方', () => {
  const t = makeShape(['###', '.#.', '.#.']);
  assert.equal(t.size, 5);
  for (const m of t.all) assert.equal(popcount(m), 5);
  const center = idx(2, 2);
  for (const m of t.byCell[center]) assert.ok(m & bit(center));
});

test('狙い：自分の行・列・まわり・半分', () => {
  const p = idx(1, 3);
  assert.equal(popcount(aimMask('prow', p)), 5);
  assert.equal(popcount(aimMask('pcol', p)), 5);
  assert.equal(popcount(aimMask('plus', p)), 9);
  assert.equal(popcount(aimMask('around', p)), 9);
  assert.equal(popcount(aimMask('around', idx(0, 0))), 4);
  assert.equal(popcount(aimMask('ring', 0)), 16);
  assert.equal(popcount(aimMask('center', 0)), 9);
  assert.equal(popcount(aimMask('half', idx(0, 2))), 10, '端にいるときは端の2列（2歩で出られる）');
  assert.equal(popcount(aimMask('half', idx(2, 2))), 15, '真ん中の列は左の3列');
  assert.ok(aimMask('half', idx(4, 2)) & bit(idx(4, 0)));
  assert.equal(aimMask('cells:6,18', 0), bit(6) | bit(18));
});

test('かけらは回して置け、外に出たら置けない', () => {
  const c = cellsFromArt(PIECES.power3.art);
  assert.deepEqual(pieceCells(c, 0, 0, 0), [0, 1, 2]);
  assert.deepEqual(pieceCells(c, 1, 0, 0).sort((a, b) => a - b), [0, 5, 10]);
  assert.equal(pieceCells(c, 0, 3, 0), null);
});

test('技の moves（最少の歩数）はデータどおり', () => {
  for (const [id, sk] of Object.entries(SKILLS)) {
    let best = 99;
    for (let start = 0; start < 25; start++) {
      const s = createBattle({ enemies: ['slime'], skills: [id], start });
      const r = reach(s, 7)[0];
      if (r) best = Math.min(best, r.d);
    }
    assert.equal(best, sk.moves, id);
  }
});
