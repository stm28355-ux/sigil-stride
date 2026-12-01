// 画面。心臓部（src/core）の結果を描くだけで、決まりは持たない。
// 操作は3通りが同居する：マウスだけ（左・右クリック・ホイール）／左手のキーボードだけ（WASD のまわり）／両手（右手で矢印・Enter）。
import { VERSION } from '../version.js';
import { N, CELLS, bit, xOf, yOf, idx, dirBetween, cellsFromArt, orientations } from '../core/board.js';
import { createBattle, act, castOption, canSweep, currentAction, isRage, enemyMul } from '../core/battle.js';
import { reach } from '../core/reach.js';
import {
  createRun, chooseStart, chooseTile, reroll, place, placeCells, skipPlace, backToPick, setLoadout, startBattle,
  finishBattle, currentEnemies, encounterOf, chooseEncounter, isBoss, chooseSkill, chooseRelic, slots, battleRules, rewardOf, bestOf, setBest, migrateRun,
  normalizeSeed, randomSeedText, buildOf, challengeSetup, challengeSlots, unlockedLists,
} from '../core/run.js';
import { SKILLS, START_SKILLS } from '../data/skills.js';
import { ENEMIES } from '../data/enemies.js';
import { PIECES, TILE_TYPES, tileValueText } from '../data/tiles.js';
import { RELICS } from '../data/relics.js';
import { CHAPTERS, RUN, BATTLES_PER_CHAPTER, CHALLENGE } from '../data/chapters.js';
import { META_ORDER } from '../data/meta.js';
import { ICONS, TILE_ICON, PLAYER, portrait, relicIcon } from './art.js';
import { installPatterns } from '../art/tiles.js';
import { fxView, PHASE_TITLE } from './words.js';
import { SFX, unlock, setVolume } from './sound.js';

const SAVE_KEY = 'sigil-stride/v1';
const SET_KEY = 'sigil-stride/settings';
const META_KEY = 'sigil-stride/meta';
const MAX_BUILDS = 6;
const app = document.getElementById('app');
const floats = document.createElement('div');
floats.className = 'floats';
document.body.appendChild(floats);

const S = {
  screen: 'title', // title / help / book / run / challenge
  mode: 'run', // 戦いが冒険の物か、挑戦の物か
  run: null,
  battle: null,
  blog: '',
  brules: null,
  settings: { volume: 0.5, blockPainted: false, sweep: false, sweepHeal: 0.5 },
  meta: { unlocked: 0, runs: 0, clears: 0, builds: [], seen: [] },
  book: 'enemy',
  seedText: randomSeedText(),
  ch: { bi: 0, lv: 1, sel: [], selInit: false, boss: CHALLENGE.bosses[0] },
  ui: { hoverSlot: -1, rot: 0, ghost: null, sel: [], result: null, showSettings: false, casted: false, focus: null, newUnlock: null },
};

// ── 保存 ──
function save() {
  try {
    localStorage.setItem(SET_KEY, JSON.stringify(S.settings));
    localStorage.setItem(META_KEY, JSON.stringify(S.meta));
    // 冒険の保存は冒険の中でだけ書く（挑戦やタイトルからは触らない。途中の冒険を消さないため）
    if (S.mode !== 'run' || S.screen !== 'run' || !S.run) return;
    if (!['over', 'end'].includes(S.run.phase)) localStorage.setItem(SAVE_KEY, JSON.stringify({ v: VERSION, run: S.run, blog: S.blog, brules: S.brules }));
    else localStorage.removeItem(SAVE_KEY);
  } catch { /* 保存できなくても遊べる */ }
}
function loadSettings() {
  try { Object.assign(S.settings, JSON.parse(localStorage.getItem(SET_KEY) || '{}')); } catch { /* 壊れていたら既定 */ }
  try { Object.assign(S.meta, JSON.parse(localStorage.getItem(META_KEY) || '{}')); } catch { /* 壊れていたら既定 */ }
  setVolume(S.settings.volume);
}
function loadRun() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!d || !d.run || ![2, 3].includes(d.run.v)) return false;
    S.run = migrateRun(d.run);
    S.mode = 'run';
    if (S.run.phase === 'place') { S.ui.ghost = [2, 2]; S.ui.rot = 0; }
    S.blog = '';
    S.battle = null;
    if (S.run.phase === 'battle') {
      // 戦いを始めたときの決まりで作り直す（設定を変えても、途中の戦いは変わらない）
      S.brules = d.brules || battleSetup(S.run).rules;
      S.battle = createBattle({ ...battleSetup(S.run), rules: S.brules });
      markSeen(currentEnemies(S.run));
      S.ui.casted = /[1-4]/.test(d.blog || '');
      for (const a of d.blog || '') { const r = act(S.battle, a); if (r.ok) { S.battle = r.s; S.blog += a; } }
      if (S.battle.over) S.ui.result = S.battle.over;
    }
    return true;
  } catch { return false; }
}
const hasSave = () => { try { const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return !!(d && d.run && [2, 3].includes(d.run.v)); } catch { return false; } };

// 決まりの試し（塗ったマスは通れない・払う）は、ボットで測って入れなかったので設定から外した。払うは秘宝「清めの箒」だけ
function ruleSettings() {
  return {};
}
function battleSetup(run) {
  return { enemies: currentEnemies(run), skills: run.loadout, tiles: run.tiles, hp: run.hp, maxHp: run.maxHp, rules: battleRules(run, ruleSettings()) };
}

// ── 小さな部品 ──
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const K = (s) => `<span class="kbd">${s}</span>`; // キーの手がかり（タッチでは隠す）

function miniShape(art, color = 'var(--sigil)', size = 12) {
  const cells = cellsFromArt(art);
  const W = Math.max(...cells.map((p) => p[0])) + 1, H = Math.max(...cells.map((p) => p[1])) + 1;
  let h = `<span class="mini" style="grid-template-columns:repeat(${W},${size}px);grid-auto-rows:${size}px">`;
  for (let y = H - 1; y >= 0; y--) for (let x = 0; x < W; x++) {
    const on = cells.some((p) => p[0] === x && p[1] === y);
    h += `<i style="${on ? `background:${color}` : ''}"></i>`;
  }
  return h + '</span>';
}

function skillNums(sk) {
  const out = [];
  if (sk.dmg) out.push(`<span class="num n-dmg">${ICONS.sword()}${sk.dmg}${sk.all ? '<small>全体</small>' : ''}</span>`);
  if (sk.block) out.push(`<span class="num n-block">${ICONS.shield()}${sk.block}</span>`);
  if (sk.heal) out.push(`<span class="num n-heal">${ICONS.plus()}${sk.heal}</span>`);
  if (sk.delay) out.push(`<span class="num n-delay">${ICONS.delay()}${sk.delay}</span>`);
  return out.join('');
}

function tileBadge(t, big = false) {
  if (!t) return '';
  const tt = TILE_TYPES[t.t];
  return `<span class="tile-badge ${big ? 'big' : ''}" style="--tc:${tt.color}">${ICONS[TILE_ICON[t.t]](tt.color)}<b>${tileValueText(t)}</b></span>`;
}

function pieceCard(id, i) {
  const p = PIECES[id], tt = TILE_TYPES[p.t];
  const size = p.art.reduce((a, r) => a + [...r].filter((c) => c === '#').length, 0);
  return `<button class="card pick" data-pick="${i}" style="--tc:${tt.color}">${K(`<span class="card-key">${i + 1}</span>`)}
    <div class="card-art">${miniShape(p.art, tt.color, 26)}<span class="card-icon">${ICONS[TILE_ICON[p.t]](tt.color)}</span></div>
    <div class="card-name">${tt.name} <b>${tileValueText({ t: p.t, v: p.v })}</b>${size > 1 ? `<small>× ${size}マス</small>` : ''}</div>
    <div class="card-text">${tt.short}</div></button>`;
}

function skillText(sk) {
  const t = [`最少 ${sk.moves}手`];
  if (sk.delay) t.push('敵を遅らせる');
  if (sk.all) t.push('全部の敵に');
  if (sk.pierce) t.push('敵の盾を通す');
  return t.join('・');
}
function skillCard(id, attrs = '', extra = '', cls = '') {
  const sk = SKILLS[id];
  return `<button class="card skillcard ${cls}" ${attrs}>
    <div class="card-art">${miniShape(sk.art, 'var(--sigil)', 18)}</div>
    <div class="card-name">${sk.name}</div>
    <div class="card-nums">${skillNums(sk)}</div>
    <div class="card-text">${skillText(sk)}</div>${extra}</button>`;
}

function hpBar(hp, max, cls = '') {
  const w = Math.max(0, Math.min(100, (hp / max) * 100));
  return `<div class="hpbar ${cls}"><i style="width:${w}%"></i><span>${Math.max(0, hp)} / ${max}</span></div>`;
}

function header() {
  if (S.mode === 'challenge' && S.screen === 'challenge') {
    const b = S.meta.builds[S.ch.bi];
    return `<header class="top"><div class="top-l"><b>挑戦 ${S.ch.lv}階</b><span class="seed-chip">種 ${esc(b ? b.seedText : '')}</span></div><div class="top-m"></div>
      <div class="top-r"><span class="hp-mini">HP ${S.battle ? Math.max(0, S.battle.hp) : ''}</span>
      <button class="icon-btn" data-act="settings" aria-label="設定">${ICONS.gear()}</button></div></header>`;
  }
  const r = S.run;
  const ch = CHAPTERS[r.chapter];
  let dots = '';
  if (ch && r.phase !== 'pickStart') {
    for (let i = 0; i <= BATTLES_PER_CHAPTER; i++) {
      const boss = i === BATTLES_PER_CHAPTER;
      dots += `<i class="dot ${i < r.step ? 'done' : i === r.step ? 'now' : ''} ${boss ? 'boss' : ''}"></i>`;
    }
  }
  const relics = r.relics.map((k) => `<span class="relic-chip" title="${esc(RELICS[k].short)}">${relicIcon(k)}${esc(RELICS[k].name)}</span>`).join('');
  return `<header class="top">
    <div class="top-l"><b>${ch && r.phase !== 'end' ? esc(ch.name) : '冒険の終わり'}</b><span class="dots">${dots}</span><span class="seed-chip">種 ${esc(r.seedText)}</span></div>
    <div class="top-m">${relics}</div>
    <div class="top-r"><span class="hp-mini">HP ${Math.max(0, S.battle ? S.battle.hp : r.hp)}/${S.battle ? S.battle.maxHp : r.maxHp}</span>
      <button class="icon-btn" data-act="settings" aria-label="設定">${ICONS.gear()}</button></div>
  </header>`;
}

// ── 画面の切り替え ──
const THEME = ['moss', 'bone', 'star'];
function render() {
  floats.innerHTML = '';
  // 背景の壁：冒険の中は章の色、挑戦は星の塔、ほかはふつう
  document.body.dataset.theme = S.screen === 'run' && S.run && CHAPTERS[S.run.chapter] ? THEME[S.run.chapter] : S.screen === 'challenge' ? 'star' : 'base';
  if (S.screen !== 'title') S.ui.confirmNew = false;
  if (S.screen === 'title') renderTitle();
  else if (S.screen === 'help') renderHelp();
  else if (S.screen === 'book') renderBook();
  else if (S.screen === 'challenge') {
    if (S.battle) renderBattle(true);
    else { app.dataset.view = 'challenge'; app.innerHTML = `<main class="screen s-challenge">${viewChallenge()}</main>` + settingsPanel(); }
  } else {
    const p = S.run.phase;
    if (p === 'battle') renderBattle(true);
    else {
      app.dataset.view = p;
      let body = '';
      if (p === 'pickStart') body = viewPickStart();
      else if (p === 'pickTile') body = viewPickTile();
      else if (p === 'place') body = viewPlace();
      else if (p === 'loadout') body = viewLoadout();
      else if (p === 'pickSkill') body = viewPickSkill();
      else if (p === 'pickRelic') body = viewPickRelic();
      else body = viewEnd();
      app.innerHTML = header() + `<main class="screen s-${p}">${body}</main>` + settingsPanel();
    }
  }
  showFocus();
}

// ── タイトル ──
function renderTitle() {
  app.dataset.view = 'title';
  const builds = S.meta.builds.length;
  app.innerHTML = `<main class="screen s-title">
    <div class="title-cast"><span class="hero">${PLAYER}</span><div class="title-art">${demoBoard()}</div><span class="boss-row">${['warden', 'lich', 'stareater'].map((l) => portrait(l)).join('')}</span></div>
    <h1>Sigil Stride<small>シジル・ストライド ─ 歩いて描く印の魔法</small></h1>
    <ul class="title-rules">
      <li><span class="tr-ic paint-sw"></span>歩くと床に色が付く</li>
      <li><span class="tr-ic">${miniShape(['#..', '###'], 'var(--sigil)', 9)}</span>色の中に形ができ、その上に立ったら技を放つ</li>
      <li><span class="tr-ic">${ICONS.burst()}</span>赤いマスには攻撃が来る。よけながら描く</li>
    </ul>
    <div class="title-btns">
      ${hasSave() ? '<button class="btn primary" data-act="continue">続きから</button>' : ''}
      <button class="btn ${hasSave() ? '' : 'primary'} ${S.ui.confirmNew ? 'danger' : ''}" data-act="new">${S.ui.confirmNew ? '今の冒険を消して始める' : '冒険を始める'}</button>
      <button class="btn" data-act="challenge" ${builds ? '' : 'disabled'}>挑戦${builds ? '' : '（1度やり遂げると開く）'}</button>
      <button class="btn" data-act="help">遊び方</button>
      <button class="btn" data-act="book">図鑑</button>
      <button class="btn" data-act="settings">設定</button>
    </div>
    <div class="seed-row"><label>種 <input id="seed" value="${esc(S.seedText)}" maxlength="12" spellcheck="false" autocomplete="off"></label>
      <button class="btn small" data-act="newSeed">別の種</button><span class="hint">同じ種なら、同じ候補が出る</span></div>
    ${S.ui.loadFailed ? '<p class="warn">続きを読み込めなかった（保存はそのまま）</p>' : ''}
    <p class="ver">版 ${VERSION}　冒険 ${S.meta.runs}回・やり遂げた ${S.meta.clears}回</p>
  </main>` + settingsPanel();
}

function demoBoard() {
  // 逆さのT字を塗った絵
  const paint = [0, 1, 2, 3, 7, 12];
  const shape = [0, 1, 2, 7, 12];
  let h = '<div class="demo">';
  for (let y = N - 1; y >= 0; y--) for (let x = 0; x < N; x++) {
    const i = idx(x, y);
    h += `<i class="${paint.includes(i) ? 'p' : ''} ${shape.includes(i) ? 's' : ''}">${i === 12 ? PLAYER : ''}</i>`;
  }
  return h + '</div>';
}

function renderHelp() {
  app.dataset.view = 'help';
  const row = (what, mouse, keys) => `<tr><th>${what}</th><td>${mouse}</td><td>${keys}</td></tr>`;
  app.innerHTML = `<main class="screen s-help"><h2>遊び方</h2>
    <div class="help-grid">
      <section><h3>歩く・塗る</h3><p>1歩＝1手。歩いたマスに色が付く。同じマスを何度通ってもよい。</p></section>
      <section><h3>放つ</h3><p>技の札の形が色の中にあり、自分がその形の上にいれば放てる。放つのは手を使わない。放つと色は今のマスだけ残る。</p></section>
      <section><h3>余り</h3><p>形に入らなかった色は「余り」。1マスごとに強さ +5%。</p></section>
      <section><h3>敵</h3><p>敵の札に、今の行動と「あと何手」が出る。その下は行動の一周（左が今。数字はダメージ、下は前の行動からの手数）。敵が2体なら、押すと狙いが変わる。${ICONS.sword()} 打つ：よけられない。盾で受ける。</p></section>
      <section><h3>予告のマス</h3><p>${ICONS.burst()} 赤：範囲攻撃。そこにいると当たり、色が全部消える。いなくても、そのマスの色は消える。${ICONS.flame()} 橙：炎が置かれる。${ICONS.rock()} 灰：岩が置かれる。マスの数字は「あと何手」。</p></section>
      <section><h3>罠</h3><p>${ICONS.flame()} 炎：入ると 3 のダメージ。 ${ICONS.rock()} 岩：入れない。数字は残りの手。</p></section>
      <section><h3>盾</h3><p>${ICONS.shield()} 盾はダメージを先に受ける。敵が動いた手の終わりに消えるので、攻撃の直前に張る。</p></section>
      <section><h3>効果マス</h3><p>どれも、放った形に入ると効く。${ICONS.bolt()} 力：強さ＋ ${ICONS.shield()} 盾：盾＋ ${ICONS.heart()} 癒：回復 ${ICONS.hourglass()} 時：狙った敵が1手遅れる</p></section>
      <section><h3>冒険</h3><p>全3章。章は戦い3つとボス。戦いは「やさしい方」と「むずかしい方」の2つから選ぶ。勝つと効果マスを1つもらって床に置く。むずかしい方に勝つと、先に技を1つ覚える。ボスに勝つと新しい技と秘宝。40手目からは敵が怒り、ダメージが2倍。</p></section>
      <section><h3>挑戦</h3><p>1度やり遂げると開く。やり遂げた床と技で、強い相手（影の印・眠れる巨像）と戦う。勝つたびに階が上がり、敵が強くなる。階は相手ごとに数える。</p></section>
    </div>
    <h3>操作（マウスだけでも、キーボードだけでも、混ぜてもよい）</h3>
    <p class="keys-note">キーボードは<b>左手だけ</b>で全部できる（WASD のまわり）。<b>両手</b>で遊ぶときは、右手で <b>矢印</b>（WASD のかわり）と <b>Enter</b>（Space のかわり）も使える。表の（ ）の中が右手のキー。ほかのキーは左手のまま。</p>
    <table class="keys-table"><thead><tr><th></th><th>マウスだけ</th><th>キーボード</th></tr></thead><tbody>
      ${row('歩く', '隣のマスを押す', 'W A S D（矢印）')}
      ${row('放つ', '札を押す・右クリック（一番強い技）', '1〜4・Space（Enter）＝一番強い技')}
      ${row('狙う敵を変える', '敵を押す・ホイール', 'Q・Tab')}
      ${row('払う（秘宝「清めの箒」）', 'ボタン', 'E')}
      ${row('効果マスを動かす・回す', 'マスに乗せる・ホイールか右クリックで回す', 'WASD（矢印）・Q と E で回す')}
      ${row('置く・選び直す・置かない', 'マスを押す・ボタン', 'Space（Enter）・X・Z')}
      ${row('選ぶ・ボタンを押す', '押す', 'WASD（矢印）で黄色の印を動かして Space（Enter）。札は 1〜3 でも')}
      ${row('引き直す', 'ボタン', 'R')}
      ${row('戦う相手・挑戦の相手を切り替える', '押す', 'Tab')}
      ${row('戦いへ', 'ボタン', 'F（Enter）')}
      ${row('戦いの結果から次へ', 'ボタン・右クリック', 'Space・F（Enter）')}
      ${row('図鑑のタブを切り替える', '押す', 'Q・E')}
      ${row('設定（遊び方・図鑑では もどる）', '歯車', 'Esc')}
    </tbody></table>
    <button class="btn primary" data-act="back">もどる${K('（Esc）')}</button></main>`;
}

// ── 図鑑：敵は戦うと載る。技と秘宝は解禁された物が見える ──
const BOOK_TABS = [['enemy', '敵'], ['skill', '技'], ['tile', '効果マス'], ['relic', '秘宝']];
function enemyChapter(id) {
  const out = CHAPTERS.filter((ch) => ch.pool.some((g) => g.includes(id)) || ch.bosses.some((g) => g.includes(id))).map((ch) => ch.name.split(' ')[0]);
  if (CHALLENGE.bosses.includes(id)) out.push('挑戦');
  return out.join('・');
}
function bookEnemies() {
  const seen = new Set(S.meta.seen || []);
  return Object.entries(ENEMIES).map(([id, d]) => {
    const where = `${enemyChapter(id)}${d.boss ? '・ボス' : ''}`;
    if (!seen.has(id)) return `<div class="bk-card unseen"><div class="por">${portrait(d.look)}</div><div><div class="bk-name">？？？</div><div class="bk-sub">${where}・戦うと載る</div></div></div>`;
    const acts = d.cycle.map((a) => `<li><span class="cd"><small>あと</small>${a.wait}</span><span class="act-fx">${a.fx.map((f) => { const v = fxView(f); return `<span class="fx ${v.cls}">${v.icon}${v.label}${v.tip ? `<small>${v.tip}</small>` : ''}</span>`; }).join('')}</span></li>`).join('');
    return `<div class="bk-card ${d.boss ? 'boss' : ''}"><div class="por">${portrait(d.look)}</div><div><div class="bk-name">${d.name}<span class="bk-hp">HP ${d.hp}</span><span class="bk-where">${where}</span></div><div class="bk-sub">行動順</div><ol class="bk-acts">${acts}</ol></div></div>`;
  }).join('');
}
function bookSkills() {
  const { skills } = unlockedLists(S.meta.unlocked);
  const open = new Set([...START_SKILLS, ...skills]);
  return Object.keys(SKILLS).map((id) => (open.has(id)
    ? skillCard(id, 'tabindex="-1"', START_SKILLS.includes(id) ? '<div class="bk-tag">始めから</div>' : '', 'bk-skill')
    : `<div class="card skillcard locked"><div class="card-art">${miniShape(SKILLS[id].art, '#555', 18)}</div><div class="card-name">？？？</div><div class="card-text">冒険を終えると開く</div></div>`)).join('');
}
function bookTiles() {
  const out = Object.entries(TILE_TYPES).map(([k, tt]) => {
    const ps = Object.values(PIECES).filter((p) => p.t === k).map((p) => `<span class="bk-piece">${miniShape(p.art, tt.color, 14)}<b>${tileValueText(p)}</b></span>`).join('');
    return `<div class="bk-card" style="--tc:${tt.color}"><div class="bk-icon">${ICONS[TILE_ICON[k]](tt.color)}</div><div><div class="bk-name">${tt.name}</div><div class="bk-sub">${tt.short}${k === 'slow' ? '（何マス入っても 1手）' : '（値は1マスごと、入った分を足す）'}</div><div class="bk-pieces">${ps}</div></div></div>`;
  });
  const hz = [[ICONS.burst(), '範囲（赤）', 'そこにいると当たり、色が全部消える。いなくても、そのマスの色は消える'], [ICONS.flame(), '炎（橙）', '入ると 3 のダメージ。数字は残りの手'], [ICONS.rock(), '岩（灰）', '入れない。数字は残りの手'], [ICONS.sword(), '打つ', 'よけられない。盾で受ける']];
  return out.join('') + '<h3 class="bk-h">敵が使う物</h3>' + hz.map(([ic, n, t]) => `<div class="bk-card"><div class="bk-icon">${ic}</div><div><div class="bk-name">${n}</div><div class="bk-sub">${t}</div></div></div>`).join('');
}
function bookRelics() {
  const { relics } = unlockedLists(S.meta.unlocked);
  return Object.entries(RELICS).map(([id, r]) => (relics.includes(id)
    ? `<div class="bk-card"><div class="bk-icon relic-ic">${relicIcon(id)}</div><div><div class="bk-name">${r.name}</div><div class="bk-sub">${esc(r.short)}</div></div></div>`
    : `<div class="bk-card unseen"><div class="bk-icon relic-ic unseen-ic">${relicIcon(id)}</div><div><div class="bk-name">？？？</div><div class="bk-sub">冒険を終えると開く</div></div></div>`)).join('');
}
function renderBook() {
  app.dataset.view = 'book';
  const seen = new Set(S.meta.seen || []);
  const cnt = { enemy: `${Object.keys(ENEMIES).filter((id) => seen.has(id)).length}/${Object.keys(ENEMIES).length}` };
  const body = { enemy: bookEnemies, skill: bookSkills, tile: bookTiles, relic: bookRelics }[S.book]();
  app.innerHTML = `<main class="screen s-book"><h2>図鑑</h2>
    <div class="bk-tabs">${BOOK_TABS.map(([k, n]) => `<button class="btn ${S.book === k ? 'on' : ''}" data-act="book:${k}">${n}${cnt[k] ? `<small> ${cnt[k]}</small>` : ''}</button>`).join('')}<span class="kbd hint">Q・E で切り替え</span></div>
    <div class="bk-list bk-${S.book}">${body}</div>
    <button class="btn primary" data-act="back">もどる${K('（Esc）')}</button></main>` + settingsPanel();
}
function bookTab(d) {
  const i = BOOK_TABS.findIndex(([k]) => k === S.book);
  S.book = BOOK_TABS[(i + d + BOOK_TABS.length) % BOOK_TABS.length][0];
  S.ui.focus = 'act:book:' + S.book;
  SFX.click();
  render();
}
function markSeen(ids) {
  S.meta.seen = S.meta.seen || [];
  for (const id of ids) if (!S.meta.seen.includes(id)) S.meta.seen.push(id);
}

function settingsPanel() {
  if (!S.ui.showSettings) return '';
  const st = S.settings;
  const inRun = S.run && S.screen === 'run';
  return `<div class="modal-wrap" data-act="closeSettings"><div class="modal" id="settings-modal">
    <h2>設定</h2>
    <label class="row">${ICONS.speaker()} 音の大きさ <input type="range" min="0" max="100" step="5" value="${Math.round(st.volume * 100)}" data-set="volume"><b>${Math.round(st.volume * 100)}</b></label>
    <div class="modal-btns"><button class="btn" data-act="help">遊び方・操作</button><button class="btn" data-act="book">図鑑</button></div>
    <div class="modal-btns">${inRun || S.screen === 'challenge' ? `<button class="btn" data-act="quit">${inRun ? '冒険を中断してタイトルへ' : 'タイトルへ'}</button>` : ''}<button class="btn primary" data-act="closeSettings">閉じる${K('（Esc）')}</button></div>
  </div></div>`;
}

const rerollBtn = (r) => `<button class="btn" data-act="reroll" ${r.rerolls > 0 ? '' : 'disabled'}>引き直す（残り ${r.rerolls}）${K('（R）')}</button>`;

// ── 始めの技 ──
function viewPickStart() {
  const r = S.run;
  return `<h2>${PHASE_TITLE.pickStart}</h2><p class="sub">始めの4つ（突き・鉤・壁・稲妻）に足す</p>
    <div class="cards">${r.offer.map((id, i) => skillCard(id, `data-pick="${i}"`, K(`<span class="card-key">${i + 1}</span>`))).join('')}</div>
    <div class="row-btns">${rerollBtn(r)}</div>`;
}

// ── 効果マスを選ぶ・置く ──
function viewPickTile() {
  const r = S.run;
  return `<h2>${PHASE_TITLE.pickTile}</h2>
    <div class="row-btns top-btns">${rerollBtn(r)}</div>
    <div class="pick-wrap"><div class="cards">${r.offer.map(pieceCard).join('')}</div>
    <div class="side-board"><div class="label">今の床</div>${staticBoard(r.tiles)}</div></div>`;
}

function staticBoard(tiles, extra = {}) {
  let h = `<div class="board static ${extra.cls || ''}" style="${extra.style || ''}">`;
  for (let y = N - 1; y >= 0; y--) for (let x = 0; x < N; x++) {
    const i = idx(x, y);
    const cls = extra.cellCls ? extra.cellCls(i) : '';
    h += `<div class="cell ${cls}" ${extra.noCell ? '' : `data-cell="${i}"`}>${tileBadge(tiles[i])}${extra.inner ? extra.inner(i) : ''}</div>`;
  }
  return h + '</div>';
}

function ghostFor(run) {
  if (!S.ui.ghost) return null;
  const p = PIECES[run.piece];
  const os = orientations(cellsFromArt(p.art), { flip: false });
  const rot = ((S.ui.rot % os.length) + os.length) % os.length;
  const o = os[rot];
  const cx = o.reduce((a, c) => a + c[0], 0) / o.length, cy = o.reduce((a, c) => a + c[1], 0) / o.length;
  const anchor = o.slice().sort((a, b) => ((a[0] - cx) ** 2 + (a[1] - cy) ** 2) - ((b[0] - cx) ** 2 + (b[1] - cy) ** 2))[0];
  const W = Math.max(...o.map((c) => c[0])) + 1, H = Math.max(...o.map((c) => c[1])) + 1;
  const [hx, hy] = S.ui.ghost;
  const ax = Math.max(0, Math.min(N - W, hx - anchor[0]));
  const ay = Math.max(0, Math.min(N - H, hy - anchor[1]));
  const cells = placeCells(run, rot, ax, ay);
  return cells ? { cells, ax, ay, rot } : null;
}

function viewPlace() {
  const r = S.run;
  const p = PIECES[r.piece], tt = TILE_TYPES[p.t];
  const g = ghostFor(r);
  const gs = new Set(g ? g.cells : []);
  const board = staticBoard(r.tiles, {
    cls: 'placing',
    style: `--tc:${tt.color}`,
    cellCls: (i) => (gs.has(i) ? (r.tiles[i] ? 'ghost over' : 'ghost') : ''),
    inner: (i) => (gs.has(i) ? `<span class="ghost-badge" style="--tc:${tt.color}">${ICONS[TILE_ICON[p.t]](tt.color)}</span>` : ''),
  });
  return `<h2>${PHASE_TITLE.place}<small>${tt.name} ${tileValueText({ t: p.t, v: p.v })}</small></h2>
    <div class="place-wrap">${board}
    <div class="place-side">
      <div class="card mini-card" style="--tc:${tt.color}">${miniShape(p.art, tt.color, 22)}<div>${tt.short}</div></div>
      <p class="hint">マスを押すと、そこにかけらが来る。かけらの上を押すと置く。<span class="kbd"><br>マウス：乗せると来る・ホイールか右クリックで回す<br>キー：WASD か矢印で動かす・Q/E で回す・Space か Enter で置く</span></p>
      <div class="col-btns">
        <button class="btn" data-act="rotate">回す${K('（Q/E）')}</button>
        <button class="btn primary" data-act="placeHere" ${g ? '' : 'disabled'}>ここに置く${K('（Space）')}</button>
        <button class="btn" data-act="backPick">選び直す${K('（X）')}</button>
        <button class="btn ghosty" data-act="skipPlace">置かない${K('（Z）')}</button>
      </div>
      ${g && g.cells.some((i) => r.tiles[i]) ? '<p class="warn">赤い枠のマスは上書きされる</p>' : ''}
    </div></div>`;
}

// ── 技を選ぶ ──
function enemyPreview(id, foresight = 0, mul = 1, hpMul = 1) {
  const d = ENEMIES[id];
  const rows = d.cycle.map((a) => `<li><span class="cd-chip">${a.wait + foresight}手</span><span class="act-fx">${a.fx.map((f) => { const v = fxView(f, mul); return `<span class="fx ${v.cls}">${v.icon}${v.label}${v.tip ? `<small>${v.tip}</small>` : ''}</span>`; }).join('')}</span></li>`).join('');
  const hp = Math.round(d.hp * hpMul);
  return `<div class="enemy-pre">${portrait(d.look)}<div><b>${d.name}</b><span class="hp-t">HP ${hp}</span><ol class="cycle">${rows}</ol></div></div>`;
}

function poolCards(pool, sel, k) {
  return `<div class="cards pool ${pool.length > 6 ? 'many' : ''}">${pool.map((id, i) => skillCard(id, `data-toggle="${id}"`,
    (sel.includes(id) ? `<span class="sel-badge">${sel.indexOf(id) + 1}</span>` : '') + (i < 9 ? K(`<span class="card-key">${i + 1}</span>`) : ''),
    sel.includes(id) ? 'on' : '')).join('')}</div><p class="hint">${sel.length} / ${k} を選んだ。${K('数字キーか、WASD で選んで Space')}</p>`;
}

function viewLoadout() {
  const r = S.run;
  const k = slots(r);
  // 画面に入った時だけ、前の持ち込み（足りなければ技の順）で埋める。全部外したら外したまま
  if (!S.ui.selInit) {
    const prev = r.loadout.filter((x) => r.pool.includes(x));
    S.ui.sel = [...prev, ...r.pool.filter((x) => !prev.includes(x))].slice(0, k);
    S.ui.selInit = true;
  }
  const boss = isBoss(r);
  const foresight = battleRules(r, ruleSettings()).foresight || 0;
  const encTabs = boss ? '' : `<div class="enc-tabs">${r.choices.map((_, i) => {
    const ids = encounterOf(r, i);
    const rw = rewardOf(r, i);
    const hard = rw && rw.tier === 2;
    return `<button class="enc-tab ${i === r.enc ? 'on' : ''} ${hard ? 'hard' : 'easy'}" data-enc="${i}"><span class="enc-lv">${hard ? '★★ むずかしい' : '★ やさしい'}</span>
      <span class="enc-body">${ids.map((id) => `<span class="enc-por">${portrait(ENEMIES[id].look)}</span>`).join('')}<span class="enc-nm">${ids.map((id) => ENEMIES[id].name).join('＋')}</span></span>
      <span class="enc-rw">${rw && rw.skill ? `<span class="rw rw-skill">${miniShape(['#.', '##'], 'var(--sigil-hi)', 6)}技を1つ</span>＋` : ''}<span class="rw rw-tile">${ICONS.bolt()}効果マス${rw && rw.tiles > 1 ? ` ×${rw.tiles}` : ''}</span></span></button>`;
  }).join('')}</div>`;
  return `<h2>${boss ? 'ボス戦 ─ ' : ''}${boss ? PHASE_TITLE.loadout : '戦う相手と技を選ぶ'}</h2>
    <div class="loadout-wrap">
      <div class="enemies-pre">${boss ? '' : `<div class="label">戦う相手（2つから選ぶ。勝つともらえる物が違う${K('・Tab で切り替え')}）</div>`}${encTabs}<div class="label">${boss ? '' : '選んだ相手の'}行動（この順にくり返す）</div>${currentEnemies(r).map((id) => enemyPreview(id, foresight, 1, battleRules(r, ruleSettings()).enemyHp || 1)).join('')}</div>
      <div><div class="label">持ち込む技（押して選ぶ）</div>${poolCards(r.pool, S.ui.sel, k)}</div>
      <div class="side-board"><div class="label">床</div>${staticBoard(r.tiles, { noCell: true })}</div>
    </div>
    <div class="row-btns"><button class="btn primary big" data-act="fight" ${S.ui.sel.length ? '' : 'disabled'}>戦う${K('（F・Enter）')}</button></div>`;
}

function viewPickSkill() {
  const r = S.run;
  const sub = r.bonusSkill ? `むずかしい相手に勝った。HP +${r.lastHeal || 0}。このあと効果マスも選ぶ` : `ボスに勝った。HP +${r.lastHeal || 0}（上限 +${RUN.bossMaxHp}）`;
  return `<h2>${PHASE_TITLE.pickSkill}</h2><p class="sub">${sub}</p>
    <div class="cards">${r.offer.map((id, i) => skillCard(id, `data-pick="${i}"`, K(`<span class="card-key">${i + 1}</span>`))).join('')}</div>
    <div class="row-btns">${rerollBtn(r)}</div>`;
}

function viewPickRelic() {
  const r = S.run;
  return `<h2>${PHASE_TITLE.pickRelic}</h2><p class="sub">${r.skillsOut ? `ボスに勝った。HP +${r.lastHeal || 0}（上限 +${RUN.bossMaxHp}）。覚える技はもう残っていない。` : ''}秘宝は冒険の間ずっと効く</p>
    <div class="cards">${r.offer.map((id, i) => `<button class="card relic" data-pick="${i}">${K(`<span class="card-key">${i + 1}</span>`)}<div class="card-art relic-art">${relicIcon(id)}</div><div class="card-name">${RELICS[id].name}</div><div class="card-text">${RELICS[id].short}</div></button>`).join('')}</div>
    <div class="row-btns">${rerollBtn(r)}</div>`;
}

function unlockName(m) {
  return m.k === 'skill' ? `技「${SKILLS[m.id].name}」` : `秘宝「${RELICS[m.id].name}」`;
}

function viewEnd() {
  const r = S.run;
  const lost = r.phase === 'over';
  const un = S.ui.newUnlock;
  const foe = lost && encounterOf(r, r.enc) ? encounterOf(r, r.enc).map((id) => portrait(ENEMIES[id].look)).join('') : '';
  return `<div class="end ${lost ? 'lost' : 'won'}"><div class="end-art">${PLAYER}${foe}${lost ? '' : r.relics.map((id) => relicIcon(id)).join('')}</div><h2>${lost ? '倒れた…' : '冒険をやり遂げた！'}</h2>
    <p>${lost ? `${CHAPTERS[r.chapter] ? CHAPTERS[r.chapter].name : ''}で倒れた。` : ''}勝った戦い ${r.won}　技 ${r.pool.length}　秘宝 ${r.relics.length}　種 ${esc(r.seedText)}</p>
    ${un ? `<p class="unlock">${ICONS.plus()} 次の冒険から ${unlockName(un)} が出るようになった</p>` : ''}
    ${lost ? '' : '<p class="unlock">この床と技で「挑戦」ができるようになった</p>'}
    <div class="side-board">${staticBoard(r.tiles, { noCell: true })}</div>
    <div class="row-btns">${lost ? '' : '<button class="btn primary" data-act="challenge">挑戦へ</button>'}<button class="btn ${lost ? 'primary' : ''}" data-act="new">もう一度（別の種）</button><button class="btn" data-act="retry">同じ種でもう一度</button><button class="btn" data-act="title">タイトルへ</button></div></div>`;
}

// ── 挑戦 ──
function viewChallenge() {
  const bs = S.meta.builds;
  if (!bs.length) return `<h2>挑戦</h2><p>1度やり遂げると開く。</p><button class="btn primary" data-act="title">もどる</button>`;
  const b = bs[S.ch.bi] || bs[0];
  const k = challengeSlots(b);
  if (!S.ch.selInit) { S.ch.sel = b.pool.slice(-k); S.ch.selInit = true; }
  const maxLv = bestOf(b, S.ch.boss) + 1;
  const list = bs.map((x, i) => `<button class="build ${i === S.ch.bi ? 'on' : ''}" data-build="${i}">${staticBoard(x.tiles, { noCell: true, cls: 'tiny' })}
    <span><b>種 ${esc(x.seedText)}</b><small>技 ${x.pool.length}・秘宝 ${x.relics.length}・HP ${x.maxHp}</small><small>最高 ${CHALLENGE.bosses.map((id) => `${ENEMIES[id].name} ${bestOf(x, id) ? bestOf(x, id) + '階' : 'まだ'}`).join('・')}</small></span></button>`).join('');
  const lvs = [];
  for (let lv = Math.max(1, maxLv - 4); lv <= maxLv; lv++) lvs.push(`<button class="btn small ${lv === S.ch.lv ? 'primary' : ''}" data-lv="${lv}">${lv}階</button>`);
  const rules = challengeSetup(b, S.ch.lv, [], ruleSettings(), S.ch.boss).rules;
  const bossTabs = `<div class="enc-tabs boss-tabs">${CHALLENGE.bosses.map((id) => `<button class="enc-tab ${id === S.ch.boss ? 'on' : ''}" data-boss="${id}"><span class="enc-body"><span class="enc-por">${portrait(ENEMIES[id].look)}</span><span class="enc-nm">${ENEMIES[id].name}<small>最高 ${bestOf(b, id) ? bestOf(b, id) + '階' : 'まだ'}</small></span></span></button>`).join('')}</div>`;
  return `<h2>挑戦<small>やり遂げた床で、強い相手と戦う</small></h2>
    <div class="ch-wrap">
      <div><div class="label">床（やり遂げた冒険）</div><div class="builds">${list}</div></div>
      <div><div class="label">相手（${K('Tab で切り替え・')}階は相手ごと）</div>${bossTabs}<div class="label">階（勝つと次の階が開く。HP ×${rules.enemyHp.toFixed(2)}・ダメージ ×${rules.enemyDmg.toFixed(2)}）</div><div class="row-btns lv-btns">${lvs.join('')}</div>
        ${enemyPreview(S.ch.boss, rules.foresight || 0, rules.enemyDmg, rules.enemyHp)}
        <div class="label">秘宝</div><p class="relic-line">${b.relics.map((id) => `<span class="relic-chip">${relicIcon(id)}${RELICS[id].name}</span>`).join('') || 'なし'}</p></div>
      <div><div class="label">持ち込む技</div>${poolCards(b.pool, S.ch.sel, k)}</div>
    </div>
    <div class="row-btns"><button class="btn" data-act="title">もどる</button><button class="btn primary big" data-act="chFight" ${S.ch.sel.length ? '' : 'disabled'}>戦う${K('（F・Enter）')}</button></div>`;
}

// ── 戦い ──
function renderBattle(full) {
  const s = S.battle;
  if (full || app.dataset.view !== 'battle') {
    app.dataset.view = 'battle';
    app.innerHTML = header() + `<main class="screen s-battle">
      <section class="enemies" id="enemies"></section>
      <section class="field"><div class="board-wrap"><div class="board live" id="board"></div><div class="banner" id="banner"></div></div>
        <div class="pad" id="pad">
          <button data-move="W" aria-label="上">▲</button><button data-move="A" aria-label="左">◀</button>
          <button data-move="S" aria-label="下">▼</button><button data-move="D" aria-label="右">▶</button>
        </div></section>
      <aside class="side" id="side"></aside>
      <div class="log" id="log"></div>
    </main><div id="result"></div>` + settingsPanel();
  }
  drawEnemies(s);
  drawBoard(s);
  drawSide(s);
  drawResult();
  const hp = app.querySelector('.hp-mini');
  if (hp) hp.textContent = `HP ${Math.max(0, s.hp)}/${s.maxHp}`;
}

function threats(s) {
  // マスごとの「来る物」：一番早い物
  const t = Array(CELLS).fill(null);
  s.enemies.forEach((e) => {
    if (e.hp <= 0) return;
    currentAction(e).fx.forEach((f, j) => {
      if (!['area', 'fire', 'rock'].includes(f.k)) return;
      const m = e.aims[j];
      for (let i = 0; i < CELLS; i++) {
        if (!(m & bit(i))) continue;
        const rank = { area: 3, fire: 2, rock: 1 }[f.k];
        const cur = t[i];
        if (!cur || e.cd < cur.cd || (e.cd === cur.cd && rank > cur.rank)) t[i] = { k: f.k, cd: e.cd, rank };
      }
    });
  });
  return t;
}

function previewMask(s) {
  // 乗せた札が放てるならその形、放てないなら一番強い札の形（使うマスはいつも盤に出す）
  const h = S.ui.hoverSlot >= 0 ? castOption(s, S.ui.hoverSlot) : null;
  if (h) return h.mask;
  const b = bestSlot(s);
  return b >= 0 ? castOption(s, b).mask : 0;
}
function bestSlot(s) {
  let best = -1, sc = -1;
  s.skills.forEach((_, i) => { const o = castOption(s, i); if (o && o.score > sc) { sc = o.score; best = i; } });
  return best;
}

function drawBoard(s) {
  const el = document.getElementById('board');
  const th = threats(s);
  const pv = previewMask(s);
  let h = '';
  for (let y = N - 1; y >= 0; y--) for (let x = 0; x < N; x++) {
    const i = idx(x, y);
    const cls = ['cell'];
    if (s.paint & bit(i)) cls.push('paint');
    if (pv & bit(i)) cls.push('pv');
    if (s.rock[i] > 0) cls.push('rock');
    if (s.fire[i] > 0) cls.push('fire');
    const t = th[i];
    if (t) { cls.push('thr', 'thr-' + t.k); if (t.cd <= 1) cls.push('thr-now'); }
    if (i === s.pos) cls.push('me');
    else if (dirBetween(s.pos, i) && !s.over) cls.push('near');
    let inner = tileBadge(s.tiles[i]);
    if (s.fire[i] > 0) inner += `<span class="hz hz-fire">${ICONS.flame()}<b>${s.fire[i]}</b></span>`;
    if (s.rock[i] > 0) inner += `<span class="hz hz-rock">${ICONS.rock()}<b>${s.rock[i]}</b></span>`;
    if (t) inner += `<span class="thr-n">${{ area: ICONS.burst(), fire: ICONS.flame(), rock: ICONS.rock() }[t.k]}${t.cd}</span>`;
    if (i === s.pos) inner += `<span class="player">${PLAYER}</span>`;
    h += `<div class="${cls.join(' ')}" data-cell="${i}">${inner}</div>`;
  }
  el.innerHTML = h;
  const banner = document.getElementById('banner');
  const first = S.mode === 'run' && S.run && S.run.won === 0;
  banner.innerHTML = !S.ui.casted && first && !s.over
    ? '歩くと色が付く。札の形ができて、その上に立ったら<span class="kbd"> <b>1〜3</b>・<b>Space</b>・右クリック・</span>札を押して放つ。<span class="b-red">赤いマス</span>には攻撃が来る'
    : '';
  banner.style.display = banner.innerHTML ? '' : 'none';
}

function drawEnemies(s) {
  const el = document.getElementById('enemies');
  el.innerHTML = s.enemies.map((e, k) => {
    const d = ENEMIES[e.id];
    const a = currentAction(e);
    // 行動のときの倍（怒り・挑戦の階）で数を出す
    const mul = enemyMul(s, s.turn + e.cd);
    const fx = a.fx.map((f) => { const v = fxView(f, mul, s.turn + e.cd >= s.rules.rageTurn); return `<span class="fx ${v.cls}">${v.icon}${v.label}${v.tip ? `<small>${v.tip}</small>` : ''}</span>`; }).join('');
    const dead = e.hp <= 0;
    return `<button class="enemy ${k === s.target && !dead ? 'target' : ''} ${dead ? 'dead' : ''}" data-target="${k}" id="enemy-${k}">
      <div class="por">${portrait(d.look)}</div>
      <div class="e-main"><div class="e-name">${d.name}${e.block ? `<span class="e-block">${ICONS.guardE()}${e.block}</span>` : ''}</div>
      ${hpBar(e.hp, e.maxHp, 'enemy-hp')}
      ${dead ? '<div class="e-dead">倒した</div>' : s.over ? '' : `<div class="intent">${fx}<span class="cd ${e.cd <= 1 ? 'now' : ''}"><small>あと</small>${e.cd}</span></div>${cycleStrip(s, e, d)}`}</div>
      ${k === s.target && !dead && s.enemies.length > 1 ? '<span class="tgt-tag">狙い</span>' : ''}
    </button>`;
  }).join('');
}

// 敵の行動の一周（今の行動が先頭。数字はダメージ・盾・回復、下は前の行動からの手数）
function cycleStrip(s, e, d) {
  const n = d.cycle.length;
  const fs = s.rules.foresight || 0;
  let at = s.turn + e.cd; // その行動が来る手（怒り・挑戦の階の倍は、行動ごとに来る手で決まる）
  let h = '';
  for (let k = 0; k < n; k++) {
    const a = d.cycle[(e.ai + k) % n];
    if (k > 0) at += a.wait + fs;
    const mul = enemyMul(s, at), raged = at >= s.rules.rageTurn;
    const ic = a.fx.map((f) => {
      const v = fxView(f, mul, raged);
      const num = f.k === 'hit' || f.k === 'area' ? Math.round(f.dmg * mul) : f.k === 'guard' ? f.block : f.k === 'heal' ? f.amt : '';
      return `<span class="cy-fx ${v.cls}">${v.icon}${num === '' ? '' : `<b>${num}</b>`}</span>`;
    }).join('');
    h += `<span class="cy ${k === 0 ? 'now' : ''}" title="${a.fx.map((f) => { const v = fxView(f, mul); return v.label + (v.tip ? '（' + v.tip + '）' : ''); }).join('・')}">${ic}<small>${k === 0 ? '今' : (a.wait + fs) + '手'}</small></span>`;
  }
  return `<div class="e-cycle" aria-label="行動の一周">${h}</div>`;
}

function drawSide(s) {
  const el = document.getElementById('side');
  const rs = reach(s, 6);
  const cards = s.skills.map((id, i) => {
    const sk = SKILLS[id];
    const o = castOption(s, i);
    let st;
    if (o) {
      const parts = [];
      if (o.dmg) parts.push(`${ICONS.sword()}${o.dmg}${o.all ? '<small>全体</small>' : ''}`);
      if (o.block) parts.push(`${ICONS.shield()}${o.block}`);
      if (o.heal) parts.push(`${ICONS.plus()}${o.heal}`);
      if (o.delay) parts.push(`${ICONS.delay()}${o.delay}`);
      st = `<div class="st ready">放てる ${parts.join(' ')}</div><div class="left">${o.left ? `余り ${o.left}（+${Math.round(o.left * s.rules.leftoverRate * 100)}%）` : ''}</div>`;
    } else {
      const x = rs[i];
      st = (s.over ? '' : `<div class="st">${x ? `あと <b>${x.d}</b> 手` : '7手以上'}</div>`) + '<div class="left"></div>';
    }
    return `<button class="skill ${o ? 'ready' : ''}" data-cast="${i}"><span class="key">${i + 1}</span>
      <div class="sk-art">${miniShape(sk.art, o ? 'var(--sigil-hi)' : 'var(--sigil)', 14)}</div>
      <div class="sk-name">${sk.name}</div><div class="sk-nums">${skillNums(sk)}</div>${st}</button>`;
  }).join('');
  const rageIn = s.rules.rageTurn - s.turn;
  const paintCnt = countBits(s.paint);
  el.innerHTML = `<div class="me-box">
      <div class="me-row"><span class="me-por">${PLAYER}</span>${hpBar(s.hp, s.maxHp, 'me-hp')}</div>
      <div class="me-stats"><span class="pill blk">${ICONS.shield()} 盾 ${s.block}</span><span class="pill">${s.turn} 手目</span><span class="pill paint-pill">色 ${paintCnt}</span>
      ${isRage(s) ? '<span class="pill rage">怒り：ダメージ2倍</span>' : rageIn <= 10 ? `<span class="pill warn">あと ${rageIn}手で敵が怒る</span>` : ''}</div>
    </div>
    <div class="skills n${s.skills.length}">${cards}</div>
    ${canSweep(s) ? `<button class="btn sweep" data-act="sweep">${ICONS.broom()} 払う（${K('E・')}1手${s.rules.sweepHeal ? `・HP+${Math.floor((paintCnt - 1) * s.rules.sweepHeal)}` : ''}）</button>` : ''}
    <p class="keys kbd">歩く：WASD・矢印・隣のマス　放つ：1〜${s.skills.length}・Space・右クリック${s.enemies.length > 1 ? '　狙い：Q・Tab・ホイール' : ''}</p>`;
}
const countBits = (m) => { let c = 0; while (m) { m &= m - 1; c++; } return c; };

function drawResult() {
  const el = document.getElementById('result');
  if (!el) return;
  const s = S.battle;
  if (!S.ui.result) { el.innerHTML = ''; return; }
  const win = S.ui.result === 'win';
  let after = '';
  if (S.mode === 'run') {
    const boss = isBoss(S.run);
    const heal = win ? Math.min(S.run.maxHp + (boss ? RUN.bossMaxHp : 0) - s.hp, boss ? RUN.bossHeal + RUN.bossMaxHp : rewardOf(S.run, S.run.enc).heal) : 0;
    after = win ? `<p>HP +${heal}${boss ? `（上限 +${RUN.bossMaxHp}）` : ''}</p>` : '';
  } else {
    const b = S.meta.builds[S.ch.bi];
    after = win && b && S.ch.lv > (S.ui.chPrevBest || 0) ? `<p>${S.ch.lv + 1}階が開いた</p>` : '';
  }
  el.innerHTML = `<div class="modal-wrap"><div class="modal result ${win ? 'won' : 'lost'}">
    <h2>${win ? '勝った' : '倒れた…'}</h2>
    <div class="res-grid"><span>手数</span><b>${s.turn}</b><span>与えた</span><b>${s.stats.dealt}</b><span>受けた</span><b>${s.stats.taken}</b>
    <span>範囲をよけた</span><b>${s.stats.areas ? `${s.stats.areas - s.stats.areaHits} / ${s.stats.areas}` : '-'}</b></div>
    ${after}
    <button class="btn primary big" data-act="afterBattle">${win ? '次へ' : '結果へ'}${K('（Space・Enter）')}</button></div></div>`;
}

// ── 戦いの行動と演出 ──
function doAct(a) {
  if (!S.battle || S.battle.over || S.ui.result) return;
  const prev = S.battle;
  const r = act(S.battle, a);
  if (!r.ok) { SFX.blocked(); shake('board', 'nudge'); return; }
  S.battle = r.s;
  S.blog += a;
  if (r.ev.some((e) => e.t === 'cast')) S.ui.casted = true;
  S.ui.hoverSlot = -1;
  save();
  renderBattle(false);
  effects(r.ev);
  moreEffects(prev, r.s, a);
  if (r.s.over === 'win' && S.mode === 'challenge') {
    const b = S.meta.builds[S.ch.bi];
    if (b) { setBest(b, S.ch.boss, S.ch.lv); save(); }
  }
  if (r.s.over) {
    setTimeout(() => { if (S.battle !== r.s) return; S.ui.result = r.s.over; drawResult(); (r.s.over === 'win' ? SFX.win : SFX.lose)(); }, 650);
  }
}
function castBest() {
  const b = bestSlot(S.battle);
  if (b >= 0) doAct(String(b + 1)); else SFX.blocked();
}
function nextTarget() {
  const s = S.battle;
  if (!s || s.over) return;
  for (let j = 1; j < s.enemies.length; j++) { const t = (s.target + j) % s.enemies.length; if (s.enemies[t].hp > 0) { doAct('xyz'[t]); break; } }
}

// 倒した・怒った・塗ったマスの演出（心臓部の出来事に出ない物は、前と後を比べる）
function moreEffects(a, b, act) {
  b.enemies.forEach((e, k) => {
    if (a.enemies[k].hp > 0 && e.hp <= 0) {
      const el = document.getElementById('enemy-' + k);
      if (el) { el.classList.add('fell'); floatAt(el, '倒した', 'f-kill'); }
      if (!b.over) SFX.kill();
    }
  });
  if (!a.over && a.turn < b.rules.rageTurn && b.turn >= b.rules.rageTurn && !b.over) {
    SFX.rage();
    shake('app', 'rageflash');
    floatAt(document.getElementById('board'), '敵が怒った（ダメージ2倍）', 'f-rage');
  }
  if ('WASD'.includes(act) && (b.paint & bit(b.pos)) && !(a.paint & bit(b.pos))) {
    const c = cellEl(b.pos);
    if (c) c.classList.add('popin');
  }
}
// ボス・挑戦の始まり：名前を大きく出す
function intro(boss) {
  if (!boss || !S.battle) return;
  const names = S.battle.enemies.map((e) => ENEMIES[e.id].name).join('・');
  const f = document.createElement('div');
  f.className = 'intro';
  f.innerHTML = `<small>${S.mode === 'challenge' ? `挑戦 ${S.ch.lv}階` : 'ボス'}</small>${names}`;
  floats.appendChild(f);
  SFX.boss();
  setTimeout(() => f.remove(), 1600);
}

function cellEl(i) { return document.querySelector(`#board [data-cell="${i}"]`); }
function flashMask(mask, cls) {
  for (let i = 0; i < CELLS; i++) if (mask & bit(i)) { const c = cellEl(i); if (c) c.classList.add(cls); }
}
function shake(id, cls = 'shake') {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
// 同じ所に続けて出す数字は、2つ目から下へずらし、少し遅らせる
const floatCount = new Map();
function floatAt(el, text, cls) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const n = floatCount.get(el.id || el) || 0;
  floatCount.set(el.id || el, n + 1);
  setTimeout(() => floatCount.delete(el.id || el), 500);
  const f = document.createElement('div');
  f.className = 'float ' + cls;
  f.innerHTML = text;
  f.style.left = r.left + r.width / 2 + 'px';
  f.style.top = r.top + r.height * 0.35 + n * 28 + window.scrollY + 'px';
  f.style.animationDelay = n * 0.15 + 's';
  floats.appendChild(f);
  setTimeout(() => f.remove(), 1100);
}

function effects(ev) {
  const s = S.battle;
  const me = () => cellEl(s.pos);
  for (const e of ev) {
    switch (e.t) {
      case 'move': SFX.step(e.paint, e.fresh); break;
      case 'cast': {
        SFX.cast(countBits(e.mask), e.dmg >= 20);
        flashMask(e.mask, 'castflash');
        break;
      }
      case 'dmg': floatAt(document.getElementById('enemy-' + e.e), `−${e.dmg}${e.absorbed ? `<small>盾 ${e.absorbed}</small>` : ''}`, 'f-dmg'); shake('enemy-' + e.e); break;
      case 'delay': floatAt(document.getElementById('enemy-' + e.e), `遅れた +${e.by}`, 'f-delay'); break;
      case 'eguard': floatAt(document.getElementById('enemy-' + e.e), `盾 +${e.gain}`, 'f-block'); SFX.block(); break;
      case 'eheal': if (e.amt > 0) floatAt(document.getElementById('enemy-' + e.e), `+${e.amt}`, 'f-heal'); break;
      case 'hurt': if (e.dmg > 0) { floatAt(me(), `−${e.dmg}`, 'f-hurt'); SFX.hurt(); shake('board'); } if (e.absorbed) floatAt(me(), `盾 ${e.absorbed}`, 'f-block'); break;
      case 'heal': if (e.amt > 0) { floatAt(me(), `+${e.amt}`, 'f-heal'); SFX.heal(); } break;
      case 'block': if (e.gain > 0) { floatAt(me(), `盾 +${e.gain}`, 'f-block'); SFX.block(); } break;
      case 'blockfade': floatAt(me(), `盾が消えた`, 'f-block'); break;
      case 'area': flashMask(e.mask, 'areaflash'); SFX.area(); if (!e.hit) { if (e.lost) floatAt(me(), `よけた<small>色 −${e.lost}</small>`, 'f-dodge'); else floatAt(me(), 'よけた', 'f-dodge'); SFX.dodge(); } break;
      case 'break': floatAt(me(), '途切れた', 'f-break'); break;
      case 'fire': flashMask(e.mask, 'fireflash'); SFX.fire(); break;
      case 'rock': flashMask(e.mask, 'rockflash'); SFX.rock(); break;
      case 'sweep': floatAt(me(), `払った ${e.cells}`, 'f-dodge'); break;
      default: break;
    }
  }
  const log = document.getElementById('log');
  if (log) log.innerHTML = logText(ev);
}

function logText(ev) {
  const out = [];
  for (const e of ev) {
    if (e.t === 'cast') out.push(`${SKILLS[S.battle.skills[e.slot]].name}${e.dmg ? ` ${e.dmg}` : ''}${e.left ? `（余り ${e.left}）` : ''}`);
    if (e.t === 'area') out.push(e.hit ? '範囲に当たった' : e.lost ? `範囲をよけた（色 −${e.lost}）` : '範囲をよけた');
    if (e.t === 'hurt' && e.src === 'hit') out.push(`打たれた ${e.dmg}`);
    if (e.t === 'hurt' && e.src === 'fire') out.push(`炎 ${e.dmg}`);
    if (e.t === 'fire') out.push('炎が置かれた');
    if (e.t === 'rock') out.push('岩が置かれた');
    if (e.t === 'eguard') out.push(`敵が守った ${e.gain}`);
    if (e.t === 'eheal') out.push(`敵が治した ${e.amt}`);
  }
  return out.join('　');
}

// 冒険が終わったら：回数を数え、解禁を1つ進め、やり遂げたら床を挑戦に残す
function endRun(run) {
  S.meta.runs++;
  S.ui.newUnlock = null;
  if (S.meta.unlocked < META_ORDER.length) { S.ui.newUnlock = META_ORDER[S.meta.unlocked]; S.meta.unlocked++; }
  if (run.result === 'clear') {
    S.meta.clears++;
    S.meta.builds.unshift(buildOf(run));
    S.meta.builds = S.meta.builds.slice(0, MAX_BUILDS);
    S.ch = { ...S.ch, bi: 0, lv: 1, sel: [], selInit: false };
  }
}

function afterBattle() {
  S.ui.calmUntil = performance.now() + 400; // 続けて押した Enter で次の画面まで進まないように
  if (S.mode === 'challenge') {
    const b = S.meta.builds[S.ch.bi];
    if (S.ui.result === 'win' && b) { setBest(b, S.ch.boss, S.ch.lv); S.ch.lv++; }
    S.battle = null; S.blog = ''; S.ui.result = null;
    save();
    render();
    return;
  }
  S.run = finishBattle(S.run, S.battle);
  if (['over', 'end'].includes(S.run.phase)) { endRun(S.run); if (S.ui.newUnlock || S.run.result === 'clear') setTimeout(() => SFX.unlock(), 250); }
  S.battle = null;
  S.blog = '';
  S.ui.result = null;
  S.ui.sel = []; S.ui.selInit = false;
  S.ui.ghost = null;
  S.ui.rot = 0;
  S.ui.focus = null;
  save();
  render();
}

// ── 入力：押す・選ぶ ──
function readSeedInput() {
  S.seedText = normalizeSeed(S.seedText) || randomSeedText();
}
function newRun(seed, unlocked = S.meta.unlocked) {
  S.mode = 'run';
  S.run = createRun(seed || S.seedText, { unlocked });
  S.seedText = randomSeedText();
  S.battle = null; S.blog = ''; S.ui.sel = []; S.ui.selInit = false; S.ui.ghost = null; S.ui.rot = 0; S.ui.result = null; S.ui.casted = false; S.ui.focus = null; S.ui.newUnlock = null;
  S.screen = 'run';
  save();
  render();
}

function onAction(a) {
  SFX.click();
  if (a.startsWith('book:')) { S.book = a.slice(5); S.ui.focus = 'act:' + a; render(); return; }
  switch (a) {
    case 'new':
      // 途中の冒険があるときは、1回目は確かめるだけ
      if (S.screen === 'title') {
        readSeedInput();
        if (hasSave() && !S.ui.confirmNew) { S.ui.confirmNew = true; S.ui.focus = 'act:new'; render(); break; }
      }
      S.ui.confirmNew = false;
      newRun(S.screen === 'title' ? S.seedText : randomSeedText());
      break;
    case 'retry': newRun(S.run.seedText, S.run.unlocked); break;
    case 'newSeed': S.seedText = randomSeedText(); render(); break;
    case 'continue': if (loadRun()) { S.screen = 'run'; S.ui.focus = null; } else { S.ui.loadFailed = true; } render(); break;
    case 'help': case 'book':
      if (S.screen !== 'help' && S.screen !== 'book') S.ui.back = S.screen;
      S.screen = a; S.ui.showSettings = false; S.ui.focus = null; window.scrollTo(0, 0); render(); break;
    case 'back': S.screen = S.ui.back || 'title'; S.ui.back = null; S.ui.focus = null; window.scrollTo(0, 0); render(); break;
    case 'challenge':
      S.screen = 'challenge'; S.mode = 'challenge'; S.battle = null; S.ui.focus = null;
      if (S.ch.bi >= S.meta.builds.length) S.ch = { ...S.ch, bi: 0, lv: 1, sel: [], selInit: false };
      if (S.meta.builds[S.ch.bi]) S.ch.lv = bestOf(S.meta.builds[S.ch.bi], S.ch.boss) + 1; // まだ勝っていない一番下の階から
      render(); break;
    case 'title': S.screen = 'title'; S.mode = 'run'; S.battle = null; S.ui.result = null; S.ui.showSettings = false; S.ui.focus = null; render(); break;
    case 'settings': S.ui.showSettings = true; S.ui.focus = null; render(); break;
    case 'closeSettings': S.ui.showSettings = false; S.ui.focus = null; save(); render(); break;
    case 'quit': S.ui.showSettings = false; save(); S.screen = 'title'; S.mode = 'run'; S.battle = null; S.ui.result = null; S.ui.focus = null; render(); break;
    case 'reroll': S.run = reroll(S.run); save(); render(); break;
    case 'rotate': S.ui.rot++; render(); break;
    case 'placeHere': doPlace(); break;
    case 'backPick': S.run = backToPick(S.run); S.ui.ghost = null; save(); render(); break;
    case 'skipPlace': S.run = skipPlace(S.run); S.ui.ghost = null; save(); render(); break;
    case 'fight': startFight(); break;
    case 'chFight': startChallenge(); break;
    case 'sweep': doAct('_'); break;
    case 'afterBattle': afterBattle(); break;
    default: break;
  }
}

function doPlace() {
  const g = ghostFor(S.run);
  if (!g) return;
  S.run = place(S.run, g.rot, g.ax, g.ay);
  S.ui.ghost = null;
  S.ui.rot = 0;
  S.ui.focus = null;
  SFX.place();
  save();
  render();
}

function startFight() {
  if (!S.ui.sel.length || S.run.phase !== 'loadout') return;
  S.run = startBattle(setLoadout(S.run, S.ui.sel));
  const setup = battleSetup(S.run);
  S.brules = setup.rules;
  S.battle = createBattle(setup);
  markSeen(currentEnemies(S.run));
  S.blog = '';
  S.ui.result = null;
  S.ui.sel = []; S.ui.selInit = false;
  S.ui.focus = null;
  save();
  render();
  intro(isBoss(S.run));
}

function startChallenge() {
  const b = S.meta.builds[S.ch.bi];
  if (!b || !S.ch.sel.length) return;
  S.mode = 'challenge';
  S.battle = createBattle(challengeSetup(b, S.ch.lv, S.ch.sel, ruleSettings(), S.ch.boss));
  markSeen([S.ch.boss]);
  S.ui.chPrevBest = bestOf(b, S.ch.boss);
  save();
  setTimeout(() => intro(true), 0);
  S.blog = '';
  S.ui.result = null;
  S.ui.casted = true;
  S.ui.focus = null;
  render();
}

function chooseBoss(id) {
  S.ch.boss = id;
  const b = S.meta.builds[S.ch.bi];
  if (b) S.ch.lv = bestOf(b, id) + 1;
  render();
}

function toggleSel(list, id, k) {
  if (list.includes(id)) return list.filter((x) => x !== id);
  if (list.length < k) return [...list, id];
  return [...list.slice(1), id];
}

function onPress(t) {
  if (t.dataset.act) { onAction(t.dataset.act); return; }
  const p = S.run && S.run.phase;
  if (t.dataset.build !== undefined) { S.ch = { ...S.ch, bi: Number(t.dataset.build), lv: bestOf(S.meta.builds[Number(t.dataset.build)], S.ch.boss) + 1, sel: [], selInit: false }; SFX.click(); render(); return; }
  if (t.dataset.boss !== undefined) { chooseBoss(t.dataset.boss); SFX.click(); return; }
  if (t.dataset.lv !== undefined) { S.ch.lv = Number(t.dataset.lv); SFX.click(); render(); return; }
  if (t.dataset.enc !== undefined) { S.run = chooseEncounter(S.run, Number(t.dataset.enc)); SFX.click(); save(); render(); return; }
  if (t.dataset.pick !== undefined) {
    const i = Number(t.dataset.pick);
    SFX.click();
    if (p === 'pickStart') S.run = chooseStart(S.run, i);
    else if (p === 'pickTile') { S.run = chooseTile(S.run, i); S.ui.ghost = [2, 2]; S.ui.rot = 0; S.ui.lastHover = null; }
    else if (p === 'pickSkill') S.run = chooseSkill(S.run, i);
    else if (p === 'pickRelic') S.run = chooseRelic(S.run, i);
    S.ui.focus = null;
    save();
    render();
    return;
  }
  if (t.dataset.toggle) {
    const id = t.dataset.toggle;
    if (S.screen === 'challenge') S.ch.sel = toggleSel(S.ch.sel, id, challengeSlots(S.meta.builds[S.ch.bi]));
    else S.ui.sel = toggleSel(S.ui.sel, id, slots(S.run));
    SFX.click();
    render();
    return;
  }
  if (t.dataset.cast !== undefined) { doAct(String(Number(t.dataset.cast) + 1)); return; }
  if (t.dataset.target !== undefined) { const k = Number(t.dataset.target); if (S.battle && k !== S.battle.target) doAct('xyz'[k]); return; }
  if (t.dataset.move) { doAct(t.dataset.move); return; }
  if (t.dataset.cell !== undefined) {
    const i = Number(t.dataset.cell);
    if (S.battle && !S.ui.result) {
      const d = dirBetween(S.battle.pos, i);
      if (d) doAct(d);
    } else if (p === 'place' && S.screen === 'run') {
      const g = ghostFor(S.run);
      if (g && g.cells.includes(i)) doPlace();
      else { S.ui.ghost = [xOf(i), yOf(i)]; render(); }
    }
  }
}

const PRESSABLE = '[data-act],[data-pick],[data-toggle],[data-cast],[data-target],[data-move],[data-cell],[data-enc],[data-build],[data-lv],[data-boss]';
app.addEventListener('click', (e) => {
  unlock();
  const t = e.target.closest(PRESSABLE);
  if (!t || t.disabled) return;
  if (t.matches('.modal-wrap') && e.target !== t) return; // 設定の外側を押したときだけ閉じる
  onPress(t);
  if (t.blur) t.blur();
});

// 右クリック：戦いでは一番強い技を放つ、置くときは回す、結果では次へ
// 戦いの画面か（遊び方・図鑑を戦いの途中に開いている間は、戦いの操作を受けない）
const inBattleView = () => !!S.battle && (S.screen === 'challenge' || (S.screen === 'run' && S.run && S.run.phase === 'battle'));
app.addEventListener('contextmenu', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (S.screen !== 'run' && S.screen !== 'challenge') return;
  e.preventDefault();
  unlock();
  if (S.ui.showSettings) return;
  if (inBattleView()) { if (S.ui.result) afterBattle(); else castBest(); return; }
  if (S.screen === 'run' && S.run.phase === 'place') { S.ui.rot++; render(); }
});

// ホイール：戦いでは狙う敵を変える、置くときは回す
let wheelAt = 0;
app.addEventListener('wheel', (e) => {
  const inBattle = inBattleView() && !S.ui.result && !S.ui.showSettings && S.battle.enemies.filter((x) => x.hp > 0).length > 1;
  const placing = S.screen === 'run' && S.run && S.run.phase === 'place' && !S.ui.showSettings;
  if (!inBattle && !placing) return;
  if (!e.target.closest('.board, .enemies, .place-wrap')) return;
  e.preventDefault();
  const now = performance.now();
  if (now - wheelAt < 180) return;
  wheelAt = now;
  if (inBattle) nextTarget();
  else { S.ui.rot += e.deltaY > 0 ? 1 : -1; render(); }
}, { passive: false });

// マウスを乗せたときだけ追う（タッチでは押した時だけ動く。1回のタップで置かれないように）
app.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  const p = S.run && S.run.phase;
  if (S.screen === 'run' && p === 'place') {
    const c = e.target.closest('[data-cell]');
    if (!c) return;
    const i = Number(c.dataset.cell);
    // 描き直したあとも同じマスの上なら動かさない（キーで動かした位置を守る）
    if (S.ui.lastHover === i) return;
    S.ui.lastHover = i;
    if (!S.ui.ghost || S.ui.ghost[0] !== xOf(i) || S.ui.ghost[1] !== yOf(i)) { S.ui.ghost = [xOf(i), yOf(i)]; render(); }
  } else if (inBattleView()) {
    const c = e.target.closest('[data-cast]');
    const v = c ? Number(c.dataset.cast) : -1;
    if (v !== S.ui.hoverSlot) { S.ui.hoverSlot = v; drawBoard(S.battle); }
  }
});

app.addEventListener('input', (e) => {
  if (e.target.id === 'seed') { S.seedText = e.target.value; return; }
  const k = e.target.dataset.set;
  if (!k) return;
  if (k === 'volume') { S.settings.volume = Number(e.target.value) / 100; setVolume(S.settings.volume); e.target.nextElementSibling.textContent = e.target.value; }
  else S.settings[k] = e.target.checked;
  save();
});

// ── キーで選ぶ（WASD・矢印で印を動かし、Space・Enter で押す）──
const NAV = '[data-act]:not(.modal-wrap),[data-pick],[data-toggle],[data-enc],[data-build],[data-lv],[data-set],[data-boss]';
function navItems() {
  const root = S.ui.showSettings ? document.getElementById('settings-modal') : (S.ui.result && inBattleView() ? document.getElementById('result') : app);
  if (!root) return [];
  return [...root.querySelectorAll(NAV)].filter((el) => !el.disabled && el.offsetParent !== null);
}
function navKey(el) {
  const d = el.dataset;
  for (const k of ['act', 'pick', 'toggle', 'enc', 'build', 'lv', 'set', 'boss']) if (d[k] !== undefined) return k + ':' + d[k];
  return '';
}
function focusedEl() {
  if (!S.ui.focus) return null;
  return navItems().find((el) => navKey(el) === S.ui.focus) || null;
}
function showFocus() {
  app.querySelectorAll('.kfocus').forEach((el) => el.classList.remove('kfocus'));
  const el = focusedEl();
  if (el) { el.classList.add('kfocus'); el.scrollIntoView({ block: 'nearest' }); }
}
function moveFocus(dx, dy) {
  const items = navItems();
  if (!items.length) return;
  const cur = focusedEl();
  if ((S.screen === 'book' || S.screen === 'help') && dy && !S.ui.showSettings) {
    const se = document.scrollingElement;
    const canDown = se.scrollTop + window.innerHeight < se.scrollHeight - 2, canUp = se.scrollTop > 0;
    if ((dy > 0 && canDown) || (dy < 0 && canUp)) { window.scrollBy(0, dy * window.innerHeight * 0.7); return; }
  }
  if (!cur && S.screen === 'book') { S.ui.focus = 'act:book:' + S.book; showFocus(); return; }
  if (!cur) {
    // 最初の印は、画面の中の札 → 主なボタン → 上の帯以外 の順（歯車には付けない）
    const inMain = items.filter((el) => !el.closest('.top'));
    const first = inMain.find((el) => el.matches('[data-pick],[data-toggle],[data-enc],[data-build]'))
      || inMain.find((el) => el.classList.contains('primary')) || inMain[0] || items[0];
    S.ui.focus = navKey(first);
    showFocus();
    return;
  }
  const a = cur.getBoundingClientRect();
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, bs = Infinity;
  for (const el of items) {
    if (el === cur) continue;
    const b = el.getBoundingClientRect();
    const vx = b.left + b.width / 2 - ax, vy = b.top + b.height / 2 - ay;
    const along = vx * dx + vy * dy;
    if (along <= 4) continue;
    const side = Math.abs(vx * dy) + Math.abs(vy * dx);
    const sc = along + side * (S.ui.showSettings ? 0.4 : 2.5);
    if (sc < bs) { bs = sc; best = el; }
  }
  if (best) { S.ui.focus = navKey(best); SFX.click(); showFocus(); }
}
function pressFocus() {
  const el = focusedEl();
  if (!el) return false;
  if (el.dataset.set !== undefined) {
    if (el.type === 'checkbox') { el.checked = !el.checked; el.dispatchEvent(new Event('input', { bubbles: true })); }
    return true;
  }
  onPress(el);
  return true;
}

const DIR = { w: 'W', arrowup: 'W', a: 'A', arrowleft: 'A', s: 'S', arrowdown: 'S', d: 'D', arrowright: 'D' };
const VEC = { W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0] };

document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && e.target.type !== 'range') {
    if (e.key === 'Enter' && e.target.id === 'seed') { e.preventDefault(); onAction('new'); }
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  unlock();
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
  const dir = DIR[k];
  const ok = (k === ' ' || k === 'enter') && !e.repeat && performance.now() > (S.ui.calmUntil || 0);
  if ((k === ' ' || k === 'enter') && !ok) { e.preventDefault(); return; }
  // 設定：Esc で開け閉め。開いている間は中だけを選ぶ
  if (k === 'escape') {
    e.preventDefault();
    if (S.ui.showSettings) onAction('closeSettings');
    else if (S.screen === 'help' || S.screen === 'book') onAction('back');
    else onAction('settings');
    return;
  }
  if (S.ui.showSettings) {
    const f = focusedEl();
    if (f && f.type === 'range' && (k === 'a' || k === 'd' || k === 'arrowleft' || k === 'arrowright')) {
      e.preventDefault();
      f.value = Number(f.value) + (k === 'a' || k === 'arrowleft' ? -5 : 5);
      f.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    if (dir) { e.preventDefault(); moveFocus(...VEC[dir]); return; }
    if (ok) { e.preventDefault(); pressFocus(); }
    return;
  }

  // 戦い
  if (S.battle && (S.screen === 'challenge' || (S.screen === 'run' && S.run.phase === 'battle'))) {
    if (S.ui.result) { if (ok || k === 'f') { e.preventDefault(); afterBattle(); } return; }
    if (dir) { e.preventDefault(); doAct(dir); return; }
    if (k >= '1' && k <= '4') { doAct(k); return; }
    if (k === ' ' || k === 'enter') { e.preventDefault(); castBest(); return; }
    if (k === 'tab' || k === 'q') { e.preventDefault(); nextTarget(); return; }
    if (k === 'e') { doAct('_'); return; }
    return;
  }

  if (S.screen === 'book' && (k === 'q' || k === 'e')) { bookTab(k === 'q' ? -1 : 1); return; }
  const p = S.screen === 'run' && S.run ? S.run.phase : null;
  // 効果マスを置く
  if (p === 'place') {
    const g = S.ui.ghost || [2, 2];
    if (dir) {
      e.preventDefault();
      const [vx, vy] = VEC[dir];
      S.ui.ghost = [Math.max(0, Math.min(N - 1, g[0] + vx)), Math.max(0, Math.min(N - 1, g[1] - vy))];
      render();
      return;
    }
    if (k === 'q') { S.ui.rot--; render(); return; }
    if (k === 'e' || k === 'r') { S.ui.rot++; render(); return; }
    if (ok) {
      e.preventDefault();
      const f = focusedEl();
      if (f && f.dataset.act) { pressFocus(); return; }
      if (!S.ui.ghost) { S.ui.ghost = [2, 2]; render(); return; }
      doPlace();
      return;
    }
    if (k === 'x' || k === 'backspace') { onAction('backPick'); return; }
    if (k === 'z') { onAction('skipPlace'); return; }
    return;
  }

  // ほかの画面：数字で直に選ぶ・R で引き直す・F で戦いへ・WASD で選んで Space
  if (['pickStart', 'pickTile', 'pickSkill', 'pickRelic'].includes(p)) {
    if (k >= '1' && k <= '3') { const b = app.querySelector(`[data-pick="${Number(k) - 1}"]`); if (b) onPress(b); return; }
    if (k === 'r') { onAction('reroll'); return; }
  }
  if (p === 'loadout' || S.screen === 'challenge') {
    if (k >= '1' && k <= '9') { const b = app.querySelectorAll('[data-toggle]')[Number(k) - 1]; if (b) onPress(b); return; }
    if (k === 'f') { onAction(p === 'loadout' ? 'fight' : 'chFight'); return; }
    if (k === 'tab' && p === 'loadout' && !isBoss(S.run)) { e.preventDefault(); S.run = chooseEncounter(S.run, 1 - S.run.enc); save(); render(); return; }
    if (k === 'tab' && S.screen === 'challenge' && S.meta.builds.length) { e.preventDefault(); const bs = CHALLENGE.bosses; chooseBoss(bs[(bs.indexOf(S.ch.boss) + 1) % bs.length]); return; }
  }
  if (dir) { e.preventDefault(); moveFocus(...VEC[dir]); return; }
  if (ok) {
    e.preventDefault();
    if (pressFocus()) return;
    const ae = document.activeElement;
    if (ae && ae !== document.body && ae.matches(NAV) && !ae.disabled) { onPress(ae); return; }
    if (S.screen === 'book') return; // 図鑑の「主なボタン」は もどる なので、印がないときは何もしない
    // 印がないときの Enter・Space は、その画面の主なボタン
    if (p === 'loadout') onAction('fight');
    else if (S.screen === 'challenge') onAction('chFight');
    else { const pr = app.querySelector('.btn.primary:not(:disabled)'); if (pr) onPress(pr); }
  }
});

// 起動
installPatterns();
loadSettings();
render();
// ブラウザの Tab で選んだ物を、黄色の印にもそろえる（Enter・Space で押されるのが同じ物になるように）
document.addEventListener('focusin', (e) => {
  const t = e.target;
  if (t && t.matches && t.matches(NAV) && t.matches(':focus-visible') && navKey(t) !== S.ui.focus) { S.ui.focus = navKey(t); showFocus(); }
});
