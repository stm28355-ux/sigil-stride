// 挑戦の強さを測る（--boss で相手）：先読みのボットで冒険をやり遂げた床を集め、階ごとに勝てるかを見る。node tools/chsim.mjs [--seeds 12]
import { createRun, chooseStart, chooseEncounter, chooseTile, place, placeCells, setLoadout, startBattle, finishBattle, currentEnemies, chooseSkill, chooseRelic, slots, battleRules, buildOf, challengeSetup, challengeSlots } from '../src/core/run.js';
import { createBattle } from '../src/core/battle.js';
import { playBattle } from '../src/bots/bots.js';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const seeds = Number(opt('seeds', 12));
const bot = opt('bot', 'careful');
const boss = opt('boss', 'sigilshade');

function combos(pool, k) {
  const out = [];
  const rec = (i, cur) => { if (cur.length === k) { out.push(cur.slice()); return; } for (let j = i; j < pool.length; j++) { cur.push(pool[j]); rec(j + 1, cur); cur.pop(); } };
  rec(0, []);
  return out;
}
function bestFight(setupFor, pool, k) {
  let best = null;
  for (const sk of combos(pool, Math.min(k, pool.length))) {
    const { s } = playBattle(createBattle(setupFor(sk)), bot);
    const v = (s.over === 'win' ? 1000 : 0) + s.hp * 10 - s.turn;
    if (!best || v > best.v) best = { v, s, sk };
  }
  return best;
}

const builds = [];
for (let seed = 1; seed <= seeds; seed++) {
  let r = createRun('C' + seed);
  for (let g = 0; g < 200 && !['end', 'over'].includes(r.phase); g++) {
    if (r.phase === 'pickStart') r = chooseStart(r, 0);
    else if (r.phase === 'pickTile') r = chooseTile(r, 0);
    else if (r.phase === 'place') {
      let done = false;
      for (const [x, y] of [[2, 2], [1, 2], [2, 1], [1, 1], [3, 2], [2, 3], [0, 0]]) { for (let rot = 0; rot < 4 && !done; rot++) if (placeCells(r, rot, x, y) && !placeCells(r, rot, x, y).some((i) => r.tiles[i])) { r = place(r, rot, x, y); done = true; } if (done) break; }
      if (!done) r = place(r, 0, 0, 0);
    } else if (r.phase === 'loadout') {
      r = chooseEncounter(r, 0);
      const b = bestFight((sk) => ({ enemies: currentEnemies(r), skills: sk, tiles: r.tiles, hp: r.hp, maxHp: r.maxHp, rules: battleRules(r) }), r.pool, slots(r));
      r = finishBattle(startBattle(setLoadout(r, b.sk)), b.s);
    } else if (r.phase === 'pickSkill') r = chooseSkill(r, 0);
    else if (r.phase === 'pickRelic') r = chooseRelic(r, 0);
  }
  if (r.phase === 'end') builds.push(buildOf(r));
}
console.log(`相手 ${boss}・ボット ${bot}・やり遂げた床 ${builds.length}/${seeds}`);
console.log('| 階 | 勝ち | 手数（平均） | 受けた（平均） |');
console.log('|---|---|---|---|');
for (let lv = 1; lv <= 6; lv++) {
  let win = 0, turns = 0, taken = 0;
  for (const b of builds) {
    const f = bestFight((sk) => challengeSetup(b, lv, sk, {}, boss), b.pool, challengeSlots(b));
    if (f.s.over === 'win') win++;
    turns += f.s.turn; taken += f.s.stats.taken;
  }
  console.log(`| ${lv} | ${win}/${builds.length} | ${(turns / builds.length).toFixed(1)} | ${(taken / builds.length).toFixed(1)} |`);
}
