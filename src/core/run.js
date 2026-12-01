// 1回の冒険の流れ。状態はただのデータ（保存できる）。運はもらう物の候補だけで、種と引いた回数から決まる。
// 流れ：pickTile → place → loadout → battle → （勝ち）pickTile → place → … ボス → pickSkill → pickRelic → 次の章の loadout
import { CELLS, cellsFromArt, pieceCells } from './board.js';
import { CHAPTERS, RUN } from '../data/chapters.js';
import { START_SKILLS, UNLOCK_SKILLS } from '../data/skills.js';
import { PIECES } from '../data/tiles.js';
import { RELICS } from '../data/relics.js';

function rand(seed, n) {
  let a = (seed + Math.imul(n + 1, 0x9e3779b9)) | 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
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

export function createRun(seed = (Date.now() % 1e9) | 0) {
  const run = {
    v: 1,
    seed,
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
    phase: 'pickTile',
    offer: [],
    piece: null,
    won: 0,
    result: null,
  };
  run.offer = offerTiles(run);
  return run;
}

const clone = (r) => ({ ...r, tiles: r.tiles.slice(), pool: r.pool.slice(), relics: r.relics.slice(), loadout: r.loadout.slice(), offer: r.offer.slice() });

function offerTiles(run) {
  // 最初は力を1つ必ず入れる（はじめて置く物を分かりやすく）
  const ids = Object.keys(PIECES);
  if (run.chapter === 0 && run.step === 0 && run.won === 0) {
    const rest = drawFrom(run, ids.filter((k) => PIECES[k].t !== 'power'), 2);
    return ['power1', ...rest];
  }
  return drawFrom(run, ids, 3);
}

export function slots(run) {
  return RUN.slots + run.relics.reduce((a, k) => a + (RELICS[k].fx.slots ? RELICS[k].fx.slots - RUN.slots : 0), 0);
}

// 戦いの決まり（レリックと設定を重ねる）
export function battleRules(run, settings = {}) {
  const r = { ...settings };
  for (const k of run.relics) {
    const fx = { ...RELICS[k].fx };
    delete fx.slots;
    Object.assign(r, fx);
  }
  return r;
}

export function currentEnemies(run) {
  const ch = CHAPTERS[run.chapter];
  if (!ch) return null;
  if (run.step < ch.battles.length) return ch.battles[run.step];
  return ch.boss;
}
export const isBoss = (run) => run.step >= CHAPTERS[run.chapter].battles.length;

// ── 選ぶ・置く ──
export function chooseTile(run, i) {
  if (run.phase !== 'pickTile' || !run.offer[i]) return run;
  const n = clone(run);
  n.piece = run.offer[i];
  n.phase = 'place';
  return n;
}

export function reroll(run) {
  if (run.rerolls <= 0 || !['pickTile', 'pickSkill', 'pickRelic'].includes(run.phase)) return run;
  const n = clone(run);
  n.rerolls--;
  if (run.phase === 'pickTile') n.offer = offerTiles(n);
  if (run.phase === 'pickSkill') n.offer = offerSkills(n);
  if (run.phase === 'pickRelic') n.offer = offerRelics(n);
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
  n.phase = 'loadout';
  return n;
}
export function skipPlace(run) {
  if (run.phase !== 'place') return run;
  return { ...clone(run), piece: null, phase: 'loadout' };
}
export function backToPick(run) {
  if (run.phase !== 'place') return run;
  return { ...clone(run), piece: null, phase: 'pickTile' };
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
  n.hp = Math.min(n.maxHp, battle.hp + (boss ? RUN.bossHeal : RUN.restHeal));
  n.lastHeal = n.hp - battle.hp;
  if (boss) {
    n.offer = offerSkills(n);
    n.phase = n.offer.length ? 'pickSkill' : 'pickRelic';
    if (n.phase === 'pickRelic') n.offer = offerRelics(n);
    return n;
  }
  n.step++;
  return advanceOrEnd(n, 'pickTile');
}

function advanceOrEnd(n, phase) {
  const ch = CHAPTERS[n.chapter];
  if (!ch || (n.step >= ch.battles.length && !ch.boss)) {
    n.phase = 'end';
    n.result = 'proto'; // 試作はここまで
    return n;
  }
  n.phase = phase;
  if (phase === 'pickTile') n.offer = offerTiles(n);
  return n;
}

function offerSkills(run) {
  return drawFrom(run, UNLOCK_SKILLS.filter((k) => !run.pool.includes(k)), 3);
}
function offerRelics(run) {
  return drawFrom(run, Object.keys(RELICS).filter((k) => !run.relics.includes(k)), 3);
}

export function chooseSkill(run, i) {
  if (run.phase !== 'pickSkill' || !run.offer[i]) return run;
  const n = clone(run);
  n.pool.push(run.offer[i]);
  n.phase = 'pickRelic';
  n.offer = offerRelics(n);
  return n;
}

export function chooseRelic(run, i) {
  if (run.phase !== 'pickRelic' || !run.offer[i]) return run;
  const n = clone(run);
  n.relics.push(run.offer[i]);
  n.chapter++;
  n.step = 0;
  n.offer = [];
  return advanceOrEnd(n, 'pickTile');
}
