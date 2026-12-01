// ボットで戦いを測る。node tools/measure.mjs [--bots a,b] [--variants a,b] [--board empty|mid] [--detail]
// 戦いの中に運はないので、ボットと持ち込む技と床が同じなら結果は毎回同じ（でたらめのボットだけ種を変えて回す）。
import { createBattle } from '../src/core/battle.js';
import { playBattle } from '../src/bots/bots.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { START_SKILLS, SKILLS } from '../src/data/skills.js';
import { CELLS, idx } from '../src/core/board.js';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const bots = opt('bots', 'random,greedy,careful,lookahead').split(',');
const variantNames = opt('variants', 'base').split(',');
const boardName = opt('board', 'grow');
const detail = args.includes('--detail');

export const VARIANTS = {
  base: {},
  noerase: { eraseOnArea: false },
  block: { blockPainted: true },
  blockheal: { blockPainted: true, sweepHeal: 0.5 },
  sweepheal: { sweep: true, sweepHeal: 0.5 },
  sweepheal1: { sweep: true, sweepHeal: 1 },
};

// 戦いの順に育つ床の例（ふつうの置き方：真ん中から）。n はそれまでにもらった効果マスの数
const GROW = [
  [12, { t: 'power', v: 0.5 }],
  [13, { t: 'power', v: 0.3 }], [14, { t: 'power', v: 0.3 }],
  [6, { t: 'guard', v: 2 }], [7, { t: 'guard', v: 2 }],
  [17, { t: 'power', v: 0.3 }], [18, { t: 'power', v: 0.3 }],
  [8, { t: 'mend', v: 3 }],
  [16, { t: 'slow', v: 1 }],
  [11, { t: 'power', v: 0.2 }], [10, { t: 'power', v: 0.2 }],
];
function board(name, stage) {
  const t = Array(CELLS).fill(null);
  if (name === 'empty') return t;
  // 1つ目は最初の1つ、そのあと戦いごとに1つ（2マスのかけらは2行ぶん）
  const steps = [1, 3, 5, 7, 8, 9, 11][Math.min(stage, 6)];
  for (const [i, tile] of GROW.slice(0, steps)) if (tile) t[i] = tile;
  return t;
}

function combos(pool, k) {
  const out = [];
  const rec = (i, cur) => {
    if (cur.length === k) { out.push(cur.slice()); return; }
    for (let j = i; j < pool.length; j++) { cur.push(pool[j]); rec(j + 1, cur); cur.pop(); }
  };
  rec(0, []);
  return out;
}

const battles = [];
CHAPTERS.forEach((ch, c) => {
  ch.battles.forEach((b, i) => battles.push({ name: `${c + 1}-${i + 1} ${b.join("+")}`, enemies: b, ch: c, stage: battles.length }));
  if (ch.boss) battles.push({ name: `${c + 1}-B ${ch.boss.join("+")}`, enemies: ch.boss, ch: c, stage: battles.length });
});

function measure(bt, bot, rules, skills) {
  const seeds = bot === 'random' ? [1, 2, 3, 4, 5, 6, 7, 8] : [1];
  const res = [];
  for (const seed of seeds) {
    const s0 = createBattle({ enemies: bt.enemies, skills, tiles: board(boardName, bt.stage), hp: 40, maxHp: 40, rules });
    const { s, log } = playBattle(s0, bot, { seed });
    res.push({ s, log });
  }
  return res;
}

const pct = (x) => (isFinite(x) ? Math.round(x * 100) + '%' : '-');
const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);

for (const vn of variantNames) {
  const rules = VARIANTS[vn];
  console.log(`\n### 決まり: ${vn} ${JSON.stringify(rules)}  床: ${boardName}`);
  console.log('| 戦い | ボット | 勝ち | 手数 | 受けた | 範囲をよけた | 範囲1回で消えた色 | 余り/回 | 効果マス/回 | 技の使われ方 | 一番よい持ち込み |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const bt of battles) {
    const pool = bt.ch === 0 ? START_SKILLS : [...START_SKILLS, 'fang', 'hammer'];
    const loads = combos(pool, 3);
    for (const bot of bots) {
      const rows = [];
      for (const sk of loads) for (const r of measure(bt, bot, rules, sk)) rows.push({ ...r, sk });
      const win = rows.filter((r) => r.s.over === 'win');
      const st = rows.map((r) => r.s.stats);
      const casts = {};
      for (const x of st) for (const [k, v] of Object.entries(x.casts)) casts[k] = (casts[k] || 0) + v;
      const totalCasts = Object.values(casts).reduce((a, b) => a + b, 0);
      const mix = Object.entries(casts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${SKILLS[k].name}${pct(v / totalCasts)}`).join(' ');
      // 一番よい持ち込み：勝って受けたダメージが少ない
      const bestRow = rows.slice().sort((a, b) => (b.s.over === 'win') - (a.s.over === 'win') || a.s.stats.taken - b.s.stats.taken || a.s.turn - b.s.turn)[0];
      const areas = avg(st.map((x) => x.areas));
      const hits = avg(st.map((x) => x.areaHits));
      console.log(`| ${bt.name} | ${bot} | ${pct(win.length / rows.length)} | ${avg(rows.map((r) => r.s.turn)).toFixed(1)} | ${avg(st.map((x) => x.taken)).toFixed(1)} | ${areas ? pct(1 - hits / areas) : '-'} | ${areas ? (avg(st.map((x) => x.paintLost)) / areas).toFixed(1) : '-'} | ${avg(st.map((x) => x.castCount ? x.leftover / x.castCount : 0)).toFixed(2)} | ${avg(st.map((x) => x.castCount ? x.tileUses / x.castCount : 0)).toFixed(2)} | ${mix} | ${bestRow.sk.map((k) => SKILLS[k].name).join('・')}（受${bestRow.s.stats.taken}・${bestRow.s.turn}手） |`);
      if (detail) console.log('  例:', bestRow.log);
    }
  }
}
