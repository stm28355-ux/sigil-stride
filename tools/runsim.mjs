// 冒険を最初から最後まで、ボットで通して測る。node tools/runsim.mjs [--bot careful] [--seeds 30]
// 決め方：効果マスは力＞盾＞時＞癒 の順で選び、真ん中寄りの空いた所に置く。持ち込む技は、組み合わせを全部ボットで試して一番よい物（人が敵を見て選ぶ代わり）。
import { createRun, chooseStart, chooseEncounter, chooseTile, place, placeCells, setLoadout, startBattle, skipPlace, finishBattle, currentEnemies, chooseSkill, chooseRelic, slots, battleRules, isBoss } from '../src/core/run.js';
import { createBattle } from '../src/core/battle.js';
import { playBattle } from '../src/bots/bots.js';
import { PIECES } from '../src/data/tiles.js';
import { CELLS, xOf, yOf } from '../src/core/board.js';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const bot = opt('bot', 'careful');
const seeds = Number(opt('seeds', 30));
const rules = JSON.parse(opt('rules', '{}'));
const pick = opt('pick', 'best'); // best＝全部試して一番（後から知っている選び方）／first＝技の並びの初めから（覚えた技は先頭に）

const W = Array.from({ length: CELLS }, (_, i) => 3 - Math.max(Math.abs(xOf(i) - 2), Math.abs(yOf(i) - 2)));
// 効果マスの好み（--pref mend,power,guard,slow で変える。--no mend でその種類を取らない）
const PREF = Object.fromEntries(opt('pref', 'power,guard,slow,mend').split(',').map((k, i) => [k, i]));
const NO = opt('no', '').split(',').filter(Boolean);
const unlocked = Number(opt('unlocked', 0));
const encMode = opt('enc', 'easy');

function bestPlace(r) {
  let best = null;
  for (let rot = 0; rot < 4; rot++) for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) {
    const cells = placeCells(r, rot, x, y);
    if (!cells) continue;
    const v = cells.reduce((a, i) => a + W[i] - (r.tiles[i] ? 4 : 0), 0);
    if (!best || v > best.v) best = { v, rot, x, y };
  }
  return best;
}

function combos(pool, k) {
  const out = [];
  const rec = (i, cur) => { if (cur.length === k) { out.push(cur.slice()); return; } for (let j = i; j < pool.length; j++) { cur.push(pool[j]); rec(j + 1, cur); cur.pop(); } };
  rec(0, []);
  return out.length ? out : [pool.slice()];
}

const stages = new Map();
let finished = 0;
let healTiles = 0;
const deaths = {};
for (let seed = 1; seed <= seeds; seed++) {
  let r = createRun('S' + seed, { unlocked });
  if (opt('give', '')) r = { ...r, relics: [opt('give', '')] }; // 始めから持たせて、秘宝の強さを比べる
  let stage = 0;
  for (let guard = 0; guard < 200 && !['end', 'over'].includes(r.phase); guard++) {
    if (r.phase === 'pickStart') r = chooseStart(r, 0);
    else if (r.phase === 'pickTile') {
      const order = r.offer.map((id, i) => [PREF[PIECES[id].t], i]).filter(([, i]) => !NO.includes(PIECES[r.offer[i]].t)).sort((a, b) => a[0] - b[0]);
      if (!order.length) { r = { ...r, phase: 'place', piece: r.offer[0] }; r = skipPlace(r); continue; }
      r = chooseTile(r, order[0][1]);
    } else if (r.phase === 'place') {
      const b = bestPlace(r);
      r = place(r, b.rot, b.x, b.y);
    } else if (r.phase === 'loadout') {
      // 戦いの候補：--enc easy（やさしい方・番号 0）／hard（むずかしい方・番号 1）／mix（種で半々）／smart（HP が 8割以上ならむずかしい方）
      const e = encMode === 'hard' ? 1 : encMode === 'mix' ? (r.seed + r.step + r.chapter) % 2 : encMode === 'smart' ? (r.hp >= r.maxHp * 0.8 ? 1 : 0) : 0;
      r = chooseEncounter(r, e);
      const enemies = currentEnemies(r);
      let best = null;
      const fixed = [...r.pool.slice(4), ...r.pool.slice(0, 4)].slice(0, slots(r));
      for (const sk of pick === 'first' ? [fixed] : combos(r.pool, Math.min(slots(r), r.pool.length))) {
        const b0 = createBattle({ enemies, skills: sk, tiles: r.tiles, hp: r.hp, maxHp: r.maxHp, rules: battleRules(r, rules) });
        const { s } = playBattle(b0, bot);
        const v = (s.over === 'win' ? 1000 : 0) + s.hp * 10 - s.turn;
        if (!best || v > best.v) best = { v, sk, s };
      }
      const name = `${r.chapter + 1}-${isBoss(r) ? 'B' : 'n'} ${enemies.join('+')}`;
      const st = stages.get(name) || { name, n: 0, win: 0, turns: [], taken: [], hpAfter: [], areas: 0, hits: 0, skills: {} };
      const s = best.s;
      st.n++;
      if (s.over === 'win') st.win++;
      st.turns.push(s.turn);
      st.taken.push(s.stats.taken);
      st.areas += s.stats.areas;
      st.hits += s.stats.areaHits;
      for (const k of best.sk) st.skills[k] = (st.skills[k] || 0) + 1;
      stages.set(name, st);
      r = finishBattle(startBattle(setLoadout(r, best.sk)), s);
      if (s.over === 'win') st.hpAfter.push(r.hp);
      else deaths[name] = (deaths[name] || 0) + 1;
      stage++;
    } else if (r.phase === 'pickSkill') r = chooseSkill(r, 0);
    else if (r.phase === 'pickRelic') r = chooseRelic(r, 0);
  }
  if (r.phase === 'end') finished++;
  healTiles += r.tiles.filter((t) => t && t.t === 'mend').length;
}

const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
console.log(`選び方 ${pick}・戦いの候補 ${encMode}・ボット ${bot}・${seeds} 回・決まり ${JSON.stringify(rules)}`);
console.log(`最後まで行けた ${finished}/${seeds}　倒れた所 ${JSON.stringify(deaths)}　終わりの床の癒マス 平均 ${(healTiles / seeds).toFixed(1)}`);
console.log('| 戦い | 着いた | 勝ち | 手数（平均・最大） | 受けた | 勝った後の HP | 範囲をよけた | 持ち込んだ技 |');
console.log('|---|---|---|---|---|---|---|---|');
for (const st of stages.values()) {
  const sk = Object.entries(st.skills).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}${v}`).join(' ');
  console.log(`| ${st.name} | ${st.n} | ${st.win} | ${avg(st.turns).toFixed(1)}・${Math.max(...st.turns)} | ${avg(st.taken).toFixed(1)} | ${avg(st.hpAfter).toFixed(1)} | ${st.areas ? Math.round((1 - st.hits / st.areas) * 100) + '%' : '-'} | ${sk} |`);
}
