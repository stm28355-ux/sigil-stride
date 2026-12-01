// 1回の冒険の流れ。状態はただのデータ（保存できる）。運はもらう物と戦いの候補だけで、種と引いた回数から決まる。
// 流れ：pickStart（始めの技）→ pickTile → place → loadout（戦いを2つから選び、技を選ぶ）→ battle → （勝ち）pickTile → …
//   → ボス → pickSkill → pickRelic → 次の章の pickTile … 第3章のボスに勝つと end（clear）
import { CELLS, cellsFromArt, pieceCells } from './board.js';
import { CHAPTERS, RUN, BATTLES_PER_CHAPTER, CHALLENGE, REWARD } from '../data/chapters.js';
import { START_SKILLS, UNLOCK_SKILLS } from '../data/skills.js';
import { PIECES } from '../data/tiles.js';
import { RELICS, START_RELICS } from '../data/relics.js';
import { META_ORDER } from '../data/meta.js';

function rand(seed, n) {
  let a = (seed + Math.imul(n + 1, 0x9e3779b9)) | 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ── 種：人が読める文字（英大文字と数字）。同じ種なら同じ候補が出る ──
const SEED_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function normalizeSeed(text) {
  return String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
}
export function seedNumber(text) {
  const t = normalizeSeed(text);
  let h = 2166136261;
  for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h | 0;
}
export function randomSeedText(rnd = Math.random) {
  let s = '';
  for (let i = 0; i < 6; i++) s += SEED_CHARS[Math.floor(rnd() * SEED_CHARS.length)];
  return s;
}

// 重ならない k 個を引く（run.draws を進める）
function drawFrom(run, list, k) {
  const bag = list.slice();
  const out = [];
  while (out.length < k && bag.length) {
    const i = Math.floor(rand(run.seed, run.draws++) * bag.length);
    out.push(bag.splice(i, 1)[0]);
  }
  return out;
}

// 冒険の外で解禁した物（meta.unlocked＝META_ORDER の何個目まで）
export function unlockedLists(unlocked = 0) {
  const skills = UNLOCK_SKILLS.slice();
  const relics = START_RELICS.slice();
  for (const m of META_ORDER.slice(0, unlocked)) (m.k === 'skill' ? skills : relics).push(m.id);
  return { skills, relics };
}

export function createRun(seedText = randomSeedText(), meta = {}) {
  const st = normalizeSeed(seedText) || 'A';
  const un = unlockedLists(meta.unlocked || 0);
  const run = {
    v: 3,
    seedText: st,
    seed: seedNumber(st),
    draws: 0,
    chapter: 0,
    step: 0, // 章の中の何番目（0〜2 がふつう、3 がボス）
    hp: RUN.hp,
    maxHp: RUN.hp,
    tiles: Array(CELLS).fill(null),
    pool: START_SKILLS.slice(),
    relics: [],
    rerolls: RUN.rerolls,
    loadout: START_SKILLS.slice(0, RUN.slots),
    phase: 'pickStart',
    offer: [],
    piece: null,
    won: 0,
    result: null,
    unlocked: meta.unlocked || 0, // 同じ種でもう一度のときに、同じ候補を出すため
    unSkills: un.skills,
    unRelics: un.relics,
    bosses: [],
    used: [], // この章で戦った候補（番号）
    choices: [], // 今の戦いの候補（番号 2つ）
    enc: 0, // 選んだ候補
    bonus: 0, // この後もらえる効果マスの残り
  };
  run.bosses = CHAPTERS.map((ch) => Math.floor(rand(run.seed, run.draws++) * ch.bosses.length));
  run.offer = offerSkills(run);
  return run;
}

const clone = (r) => ({
  ...r, tiles: r.tiles.slice(), pool: r.pool.slice(), relics: r.relics.slice(), loadout: r.loadout.slice(), offer: r.offer.slice(),
  used: r.used.slice(), choices: r.choices.slice(),
});

// 引き直しでは、今の候補を除いて引く。残りが足りなければ、残りを全部入れて、足りない分だけ前の候補から引く
function drawFresh(run, list, k, prev = []) {
  const rest = list.filter((x) => !prev.includes(x));
  if (rest.length >= k) return drawFrom(run, rest, k);
  const back = list.filter((x) => prev.includes(x));
  return [...rest, ...drawFrom(run, back, Math.min(k - rest.length, back.length))];
}

function offerTiles(run, prev = []) {
  // 最初は力を1つ必ず入れる（はじめて置く物を分かりやすく）
  const ids = Object.keys(PIECES);
  if (run.chapter === 0 && run.step === 0 && run.won === 0) {
    const rest = drawFrom(run, ids.filter((k) => PIECES[k].t !== 'power'), 2);
    return ['power1', ...rest];
  }
  return drawFresh(run, ids, 3, prev);
}

export function slots(run) {
  return RUN.slots + run.relics.reduce((a, k) => a + (RELICS[k].fx.slots ? RELICS[k].fx.slots - RUN.slots : 0), 0);
}

// 戦いの決まり（設定に秘宝を重ねる）
export function battleRules(run, settings = {}) {
  const r = { ...settings };
  for (const k of run.relics) {
    const fx = { ...RELICS[k].fx };
    delete fx.slots;
    delete fx.maxHp;
    if (fx.enemyHp) { r.enemyHp = (r.enemyHp || 1) * fx.enemyHp; delete fx.enemyHp; } // 敵の HP の倍は重ねてかける
    Object.assign(r, fx);
  }
  return r;
}

export const isBoss = (run) => run.step >= BATTLES_PER_CHAPTER;

// 戦いの候補を2つ出す：やさしい（tier 1）から1つ、むずかしい（tier 2）から1つ。まだ戦っていない物から
function offerBattles(run) {
  const ch = CHAPTERS[run.chapter];
  const rest = ch.pool.map((_, i) => i).filter((i) => !run.used.includes(i));
  const out = [];
  for (const t of [1, 2]) {
    const c = rest.filter((i) => tierOf(ch, i) === t && !out.includes(i));
    out.push(...drawFrom(run, c.length ? c : rest.filter((i) => !out.includes(i)), 1));
  }
  return out;
}
const tierOf = (ch, i) => (ch.tier ? ch.tier[i] : 1);
// 選んだ候補の報酬 { tiles, heal, skill, tier }（ボスは null）。
// むずかしい方の「技を1つ」は、覚える技が残っていなければ「効果マスをもう1つ」に変わる（札にもそう出す）
export const canLearn = (run) => run.unSkills.some((k) => !run.pool.includes(k));
export function rewardOf(run, i) {
  const ch = CHAPTERS[run.chapter];
  if (!ch || isBoss(run) || run.choices[i] === undefined) return null;
  const tier = tierOf(ch, run.choices[i]);
  const rw = { ...REWARD[tier], tier };
  if (rw.skill && !canLearn(run)) { rw.skill = false; rw.tiles += 1; }
  return rw;
}

export function encounterOf(run, i) {
  const ch = CHAPTERS[run.chapter];
  if (!ch) return null;
  if (isBoss(run)) return ch.bosses[run.bosses[run.chapter]];
  return ch.pool[run.choices[i]];
}
export function currentEnemies(run) {
  return encounterOf(run, run.enc);
}

// ── 選ぶ・置く ──
export function chooseStart(run, i) {
  if (run.phase !== 'pickStart' || !run.offer[i]) return run;
  const n = clone(run);
  n.pool.push(run.offer[i]);
  n.phase = 'pickTile';
  n.offer = offerTiles(n);
  return n;
}

export function chooseTile(run, i) {
  if (run.phase !== 'pickTile' || !run.offer[i]) return run;
  const n = clone(run);
  n.piece = run.offer[i];
  n.phase = 'place';
  return n;
}

export function reroll(run) {
  if (run.rerolls <= 0 || !['pickStart', 'pickTile', 'pickSkill', 'pickRelic'].includes(run.phase)) return run;
  const n = clone(run);
  n.rerolls--;
  if (run.phase === 'pickTile') n.offer = offerTiles(n, run.offer);
  if (run.phase === 'pickStart' || run.phase === 'pickSkill') n.offer = offerSkills(n, run.offer);
  if (run.phase === 'pickRelic') n.offer = offerRelics(n, run.offer);
  return n;
}

// かけらを置く（向き r、左下 ax,ay）。外に出るなら置けない。重なったら上書き
export function placeCells(run, r, ax, ay) {
  if (!run.piece) return null;
  return pieceCells(cellsFromArt(PIECES[run.piece].art), r, ax, ay);
}
export function place(run, r, ax, ay) {
  const cells = placeCells(run, r, ax, ay);
  if (run.phase !== 'place' || !cells) return run;
  const n = clone(run);
  const p = PIECES[run.piece];
  for (const i of cells) n.tiles[i] = { t: p.t, v: p.v };
  n.piece = null;
  return afterPlace(n);
}
export function skipPlace(run) {
  if (run.phase !== 'place') return run;
  const n = clone(run);
  n.piece = null;
  return afterPlace(n);
}
export function backToPick(run) {
  if (run.phase !== 'place') return run;
  return { ...clone(run), piece: null, phase: 'pickTile' };
}

// 置いた後：まだもらえる効果マスがあれば、もう1つ選ぶ
function afterPlace(n) {
  if (n.bonus > 0) {
    n.bonus--;
    n.phase = 'pickTile';
    n.offer = offerTiles(n);
    return n;
  }
  return toLoadout(n);
}
function toLoadout(n) {
  n.phase = 'loadout';
  n.enc = 0;
  n.choices = isBoss(n) ? [] : offerBattles(n);
  return n;
}

// 戦いの候補を選ぶ（ボスは1つだけ）
export function chooseEncounter(run, i) {
  if (run.phase !== 'loadout' || isBoss(run) || run.choices[i] === undefined) return run;
  return { ...clone(run), enc: i };
}

export function setLoadout(run, list) {
  const n = clone(run);
  n.loadout = list.filter((k) => n.pool.includes(k)).slice(0, slots(run));
  return n;
}
export function startBattle(run) {
  if (run.phase !== 'loadout' || !run.loadout.length) return run;
  return { ...clone(run), phase: 'battle' };
}

// 戦いが終わった（勝ち・負け）
export function finishBattle(run, battle) {
  const n = clone(run);
  if (battle.over !== 'win') {
    n.phase = 'over';
    n.hp = 0;
    n.result = 'lose';
    return n;
  }
  n.won++;
  const boss = isBoss(run);
  const rw = rewardOf(run, run.enc);
  n.bonus = rw ? rw.tiles - 1 : 0;
  if (!boss) n.used.push(run.choices[run.enc]);
  if (boss) n.maxHp += RUN.bossMaxHp;
  n.hp = Math.min(n.maxHp, battle.hp + (boss ? RUN.bossHeal + RUN.bossMaxHp : rw.heal));
  n.lastHeal = n.hp - battle.hp;
  n.choices = [];
  if (boss) {
    if (n.chapter >= CHAPTERS.length - 1) {
      n.phase = 'end';
      n.result = 'clear';
      return n;
    }
    n.offer = offerSkills(n);
    n.skillsOut = !n.offer.length; // 覚える技がもう無い（秘宝の画面でそう伝える）
    n.phase = n.offer.length ? 'pickSkill' : 'pickRelic';
    if (n.phase === 'pickRelic') n.offer = offerRelics(n);
    return n;
  }
  n.step++;
  // むずかしい方の報酬：先に技を1つ覚える（覚える技が残っていれば）
  if (rw && rw.skill) {
    n.offer = offerSkills(n);
    if (n.offer.length) { n.phase = 'pickSkill'; n.bonusSkill = true; return n; }
  }
  n.phase = 'pickTile';
  n.offer = offerTiles(n);
  return n;
}

function offerSkills(run, prev = []) {
  return drawFresh(run, run.unSkills.filter((k) => !run.pool.includes(k)), 3, prev);
}
function offerRelics(run, prev = []) {
  return drawFresh(run, run.unRelics.filter((k) => !run.relics.includes(k)), 3, prev);
}

export function chooseSkill(run, i) {
  if (run.phase !== 'pickSkill' || !run.offer[i]) return run;
  const n = clone(run);
  n.pool.push(run.offer[i]);
  if (run.bonusSkill) {
    n.bonusSkill = false;
    n.phase = 'pickTile';
    n.offer = offerTiles(n);
    return n;
  }
  n.phase = 'pickRelic';
  n.offer = offerRelics(n);
  return n;
}

export function chooseRelic(run, i) {
  if (run.phase !== 'pickRelic' || !run.offer[i]) return run;
  const n = clone(run);
  const id = run.offer[i];
  n.relics.push(id);
  n.skillsOut = false;
  const up = RELICS[id].fx.maxHp || 0;
  if (up) { n.maxHp += up; n.hp += up; }
  n.chapter++;
  n.step = 0;
  n.used = [];
  n.phase = 'pickTile';
  n.offer = offerTiles(n);
  return n;
}

// ── 挑戦：クリアした冒険の床・技・秘宝で、影の印と戦う。階 lv が上がるほど強い ──
export function buildOf(run) {
  return { seedText: run.seedText, tiles: run.tiles.slice(), pool: run.pool.slice(), relics: run.relics.slice(), maxHp: run.maxHp, best: 0, bests: {} };
}
// 相手ごとの最高の階（0.4 までの床は best が影の印の分）
export function bestOf(build, boss) {
  if (build.bests && build.bests[boss] !== undefined) return build.bests[boss];
  return boss === CHALLENGE.bosses[0] ? build.best || 0 : 0;
}
export function setBest(build, boss, lv) {
  build.bests = build.bests || {};
  build.bests[boss] = Math.max(bestOf(build, boss), lv);
  if (boss === CHALLENGE.bosses[0]) build.best = build.bests[boss];
}
export function challengeSetup(build, lv, loadout, settings = {}, boss = CHALLENGE.bosses[0]) {
  const k = RUN.slots + build.relics.reduce((a, id) => a + (RELICS[id].fx.slots ? RELICS[id].fx.slots - RUN.slots : 0), 0);
  const rules = battleRules({ relics: build.relics }, settings);
  rules.enemyHp = (rules.enemyHp || 1) * (1 + CHALLENGE.hpStep * (lv - 1));
  rules.enemyDmg = 1 + CHALLENGE.dmgStep * (lv - 1);
  return {
    enemies: [boss],
    skills: loadout.filter((x) => build.pool.includes(x)).slice(0, k),
    tiles: build.tiles,
    hp: build.maxHp,
    maxHp: build.maxHp,
    rules,
  };
}
export function challengeSlots(build) {
  return slots({ relics: build.relics });
}

// 0.4 までの保存（v2）は、戦いの候補の並びが今と違う。番号を今の並びに移す（同じ敵の組。無くなった組は、同じ先頭の敵のむずかしい方へ）
const OLD_POOLS = [
  [['slime'], ['salamander'], ['golem', 'bat'], ['shroom'], ['slime', 'bat']],
  [['wisp', 'bat'], ['knight'], ['archer'], ['book', 'bat'], ['archer', 'wisp']],
  [['mirror'], ['storm', 'bat'], ['drake'], ['shade', 'book'], ['mirror', 'wisp']],
];
export function migrateRun(run) {
  if (!run || run.v !== 2) return run;
  const n = { ...run, v: 3, bonus: run.bonus || 0 };
  const ch = CHAPTERS[run.chapter];
  const old = OLD_POOLS[run.chapter];
  if (ch && old) {
    const map = (i) => {
      const ids = old[i];
      if (!ids) return i;
      let j = ch.pool.findIndex((g) => g.join() === ids.join());
      if (j < 0) j = ch.pool.findIndex((g, k) => g[0] === ids[0] && tierOf(ch, k) === (ids.length > 1 ? 2 : 1));
      return j < 0 ? 0 : j;
    };
    n.choices = (run.choices || []).map(map);
    n.used = (run.used || []).map(map);
  }
  return n;
}
