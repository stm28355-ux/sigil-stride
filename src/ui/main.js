// 画面。心臓部（src/core）の結果を描くだけで、決まりは持たない。
import { VERSION } from '../version.js';
import { N, CELLS, bit, xOf, yOf, idx, dirBetween, cellsFromArt, orientations } from '../core/board.js';
import { createBattle, act, castOption, canSweep, currentAction, isRage, skillShape } from '../core/battle.js';
import { reach } from '../core/reach.js';
import {
  createRun, chooseTile, reroll, place, placeCells, skipPlace, backToPick, setLoadout, startBattle,
  finishBattle, currentEnemies, isBoss, chooseSkill, chooseRelic, slots, battleRules,
} from '../core/run.js';
import { SKILLS } from '../data/skills.js';
import { ENEMIES } from '../data/enemies.js';
import { PIECES, TILE_TYPES, tileValueText } from '../data/tiles.js';
import { RELICS } from '../data/relics.js';
import { CHAPTERS, RUN } from '../data/chapters.js';
import { ICONS, TILE_ICON, PLAYER, portrait } from './art.js';
import { fxView, aimName, PHASE_TITLE } from './words.js';
import { SFX, unlock, setVolume } from './sound.js';

const SAVE_KEY = 'sigil-stride/v1';
const SET_KEY = 'sigil-stride/settings';
const app = document.getElementById('app');
const floats = document.createElement('div');
floats.className = 'floats';
document.body.appendChild(floats);

const S = {
  screen: 'title',
  run: null,
  battle: null,
  blog: '',
  settings: { volume: 0.5, blockPainted: false, sweep: false, sweepHeal: 0.5 },
  ui: { hoverSlot: -1, rot: 0, ghost: null, sel: [], result: null, showSettings: false, casted: false },
};

// ── 保存 ──
function save() {
  try {
    localStorage.setItem(SET_KEY, JSON.stringify(S.settings));
    if (S.run && !['over', 'end'].includes(S.run.phase)) localStorage.setItem(SAVE_KEY, JSON.stringify({ v: VERSION, run: S.run, blog: S.blog }));
    else localStorage.removeItem(SAVE_KEY);
  } catch { /* 保存できなくても遊べる */ }
}
function loadSettings() {
  try { Object.assign(S.settings, JSON.parse(localStorage.getItem(SET_KEY) || '{}')); } catch { /* 壊れていたら既定 */ }
  setVolume(S.settings.volume);
}
function loadRun() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!d || !d.run || d.run.v !== 1) return false;
    S.run = d.run;
    S.blog = '';
    S.battle = null;
    if (S.run.phase === 'battle') {
      S.battle = createBattle(battleSetup(S.run));
      for (const a of d.blog || '') { const r = act(S.battle, a); if (r.ok) { S.battle = r.s; S.blog += a; } }
      if (S.battle.over) S.ui.result = S.battle.over;
    }
    return true;
  } catch { return false; }
}
const hasSave = () => { try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; } };

function ruleSettings() {
  return { blockPainted: S.settings.blockPainted, sweep: S.settings.sweep, sweepHeal: S.settings.sweep ? S.settings.sweepHeal : 0 };
}
function battleSetup(run) {
  return { enemies: currentEnemies(run), skills: run.loadout, tiles: run.tiles, hp: run.hp, maxHp: run.maxHp, rules: battleRules(run, ruleSettings()) };
}

// ── 小さな部品 ──
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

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
  return `<button class="card pick" data-pick="${i}" style="--tc:${tt.color}">
    <div class="card-art">${miniShape(p.art, tt.color, 26)}<span class="card-icon">${ICONS[TILE_ICON[p.t]](tt.color)}</span></div>
    <div class="card-name">${tt.name} <b>${tileValueText({ t: p.t, v: p.v })}</b>${size > 1 ? `<small>× ${size}マス</small>` : ''}</div>
    <div class="card-text">${tt.short}</div></button>`;
}

function skillCard(id, attrs = '', extra = '') {
  const sk = SKILLS[id];
  return `<button class="card skillcard" ${attrs}>
    <div class="card-art">${miniShape(sk.art, 'var(--sigil)', 18)}</div>
    <div class="card-name">${sk.name}</div>
    <div class="card-nums">${skillNums(sk)}</div>
    <div class="card-text">最少 ${sk.moves}手${sk.delay ? '・敵を遅らせる' : ''}${sk.all ? '・全部の敵に' : ''}</div>${extra}</button>`;
}

function hpBar(hp, max, cls = '') {
  const w = Math.max(0, Math.min(100, (hp / max) * 100));
  return `<div class="hpbar ${cls}"><i style="width:${w}%"></i><span>${Math.max(0, hp)} / ${max}</span></div>`;
}

function header() {
  const r = S.run;
  const ch = CHAPTERS[r.chapter];
  let dots = '';
  if (ch) {
    const total = ch.battles.length + (ch.boss ? 1 : 0);
    for (let i = 0; i < total; i++) {
      const boss = ch.boss && i === total - 1;
      dots += `<i class="dot ${i < r.step ? 'done' : i === r.step ? 'now' : ''} ${boss ? 'boss' : ''}"></i>`;
    }
  }
  const relics = r.relics.map((k) => `<span class="relic-chip" title="${esc(RELICS[k].short)}">${esc(RELICS[k].name)}</span>`).join('');
  return `<header class="top">
    <div class="top-l"><b>${ch ? esc(ch.name) : '冒険の終わり'}</b><span class="dots">${dots}</span></div>
    <div class="top-m">${relics}</div>
    <div class="top-r"><span class="hp-mini">HP ${S.battle ? S.battle.hp : r.hp}/${r.maxHp}</span>
      <button class="icon-btn" data-act="settings" aria-label="設定">${ICONS.gear()}</button></div>
  </header>`;
}

// ── 画面の切り替え ──
function render() {
  floats.innerHTML = '';
  if (S.screen === 'title') return renderTitle();
  if (S.screen === 'help') return renderHelp();
  const p = S.run.phase;
  if (p === 'battle') return renderBattle(true);
  app.dataset.view = p;
  let body = '';
  if (p === 'pickTile') body = viewPickTile();
  else if (p === 'place') body = viewPlace();
  else if (p === 'loadout') body = viewLoadout();
  else if (p === 'pickSkill') body = viewPickSkill();
  else if (p === 'pickRelic') body = viewPickRelic();
  else body = viewEnd();
  app.innerHTML = header() + `<main class="screen s-${p}">${body}</main>` + settingsPanel();
}

// ── タイトル ──
function renderTitle() {
  app.dataset.view = 'title';
  app.innerHTML = `<main class="screen s-title">
    <div class="title-art">${demoBoard()}</div>
    <h1>Sigil Stride<small>シジル・ストライド ─ 歩いて描く印の魔法</small></h1>
    <ul class="title-rules">
      <li><span class="tr-ic paint-sw"></span>歩くと床に色が付く</li>
      <li><span class="tr-ic">${miniShape(['#..', '###'], 'var(--sigil)', 9)}</span>色の中に形ができ、その上に立ったら技を放つ</li>
      <li><span class="tr-ic">${ICONS.burst()}</span>赤いマスには攻撃が来る。よけながら描く</li>
    </ul>
    <div class="title-btns">
      ${hasSave() ? '<button class="btn primary" data-act="continue">続きから</button>' : ''}
      <button class="btn ${hasSave() ? '' : 'primary'}" data-act="new">冒険を始める</button>
      <button class="btn" data-act="help">遊び方</button>
      <button class="btn" data-act="settings">設定</button>
    </div>
    <p class="ver">試作 ${VERSION}（章1 と 章2 の頭まで）</p>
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
  app.innerHTML = `<main class="screen s-help"><h2>遊び方</h2>
    <div class="help-grid">
      <section><h3>歩く・塗る</h3><p>WASD・矢印・隣のマスを押すと1歩。1歩＝1手。歩いたマスに色が付く。同じマスを何度通ってもよい。</p></section>
      <section><h3>放つ</h3><p>技の札の形が色の中にあり、自分がその形の上にいれば放てる（1〜4 キー・Space・札を押す）。放つのは手を使わない。放つと色は今のマスだけ残る。</p></section>
      <section><h3>余り</h3><p>形に入らなかった色は「余り」。1マスごとに強さ +5%。</p></section>
      <section><h3>敵</h3><p>敵の札に、次の行動と「あと何手」が出る。赤いマスは範囲攻撃。そこにいると当たり、色が全部消える。いなくても、そのマスの色は消える。</p></section>
      <section><h3>罠</h3><p>${ICONS.flame()} 炎：入ると 3 のダメージ。 ${ICONS.rock()} 岩：入れない。数字は残りの手。</p></section>
      <section><h3>効果マス</h3><p>${ICONS.bolt()} 力：形に入ると強さ＋ ${ICONS.shield()} 盾：形に入ると盾＋ ${ICONS.heart()} 癒：塗ると回復 ${ICONS.hourglass()} 時：形に入ると狙った敵が1手遅れる</p></section>
      <section><h3>冒険</h3><p>戦いに勝つと効果マスを1つもらい、床に置く（回せる・上書きできる）。章のボスに勝つと、新しい技とレリック。40手を越えると敵が怒る。</p></section>
    </div>
    <button class="btn primary" data-act="title">もどる</button></main>`;
}

function settingsPanel() {
  if (!S.ui.showSettings) return '';
  const st = S.settings;
  return `<div class="modal-wrap"><div class="modal">
    <h2>設定</h2>
    <label class="row">${ICONS.speaker()} 音の大きさ <input type="range" min="0" max="100" step="5" value="${Math.round(st.volume * 100)}" data-set="volume"><b>${Math.round(st.volume * 100)}</b></label>
    <h3>決まりの試し（次の戦いから）</h3>
    <label class="row"><input type="checkbox" data-set="blockPainted" ${st.blockPainted ? 'checked' : ''}> 塗ったマスは通れない（払うも使える）</label>
    <label class="row"><input type="checkbox" data-set="sweep" ${st.sweep ? 'checked' : ''}> 払う（E・1手）：色を消して、2マスごとに HP+1</label>
    <div class="modal-btns">${S.run && S.screen === 'run' ? '<button class="btn" data-act="quit">冒険をやめてタイトルへ</button>' : ''}<button class="btn primary" data-act="closeSettings">閉じる</button></div>
  </div></div>`;
}

// ── 効果マスを選ぶ・置く ──
function viewPickTile() {
  const r = S.run;
  return `<h2>${PHASE_TITLE.pickTile}</h2>
    <div class="pick-wrap"><div class="cards">${r.offer.map(pieceCard).join('')}</div>
    <div class="side-board"><div class="label">今の床</div>${staticBoard(r.tiles)}</div></div>
    <div class="row-btns"><button class="btn" data-act="reroll" ${r.rerolls > 0 ? '' : 'disabled'}>引き直す（残り ${r.rerolls}）</button></div>`;
}

function staticBoard(tiles, extra = {}) {
  let h = `<div class="board static ${extra.cls || ''}">`;
  for (let y = N - 1; y >= 0; y--) for (let x = 0; x < N; x++) {
    const i = idx(x, y);
    const cls = extra.cellCls ? extra.cellCls(i) : '';
    h += `<div class="cell ${cls}" data-cell="${i}">${tileBadge(tiles[i])}${extra.inner ? extra.inner(i) : ''}</div>`;
  }
  return h + '</div>';
}

function ghostFor(run) {
  if (!S.ui.ghost) return null;
  const p = PIECES[run.piece];
  const os = orientations(cellsFromArt(p.art), { flip: false });
  const o = os[S.ui.rot % os.length];
  const cx = o.reduce((a, c) => a + c[0], 0) / o.length, cy = o.reduce((a, c) => a + c[1], 0) / o.length;
  const anchor = o.slice().sort((a, b) => ((a[0] - cx) ** 2 + (a[1] - cy) ** 2) - ((b[0] - cx) ** 2 + (b[1] - cy) ** 2))[0];
  const W = Math.max(...o.map((c) => c[0])) + 1, H = Math.max(...o.map((c) => c[1])) + 1;
  const [hx, hy] = S.ui.ghost;
  const ax = Math.max(0, Math.min(N - W, hx - anchor[0]));
  const ay = Math.max(0, Math.min(N - H, hy - anchor[1]));
  const cells = placeCells(run, S.ui.rot, ax, ay);
  return cells ? { cells, ax, ay } : null;
}

function viewPlace() {
  const r = S.run;
  const p = PIECES[r.piece], tt = TILE_TYPES[p.t];
  const g = ghostFor(r);
  const gs = new Set(g ? g.cells : []);
  const board = staticBoard(r.tiles, {
    cls: 'placing',
    cellCls: (i) => (gs.has(i) ? (r.tiles[i] ? 'ghost over' : 'ghost') : ''),
    inner: (i) => (gs.has(i) ? `<span class="ghost-badge" style="--tc:${tt.color}">${ICONS[TILE_ICON[p.t]](tt.color)}</span>` : ''),
  });
  return `<h2>${PHASE_TITLE.place}<small>${tt.name} ${tileValueText({ t: p.t, v: p.v })}</small></h2>
    <div class="place-wrap">${board}
    <div class="place-side">
      <div class="card mini-card" style="--tc:${tt.color}">${miniShape(p.art, tt.color, 22)}<div>${tt.short}</div></div>
      <p class="hint">マスを押すと、そこにかけらが来る。もう一度押すと置く。<br>R：回す　Enter：置く</p>
      <div class="col-btns">
        <button class="btn" data-act="rotate">回す（R）</button>
        <button class="btn primary" data-act="placeHere" ${g ? '' : 'disabled'}>ここに置く</button>
        <button class="btn" data-act="backPick">選び直す</button>
        <button class="btn ghosty" data-act="skipPlace">置かない</button>
      </div>
      ${g && g.cells.some((i) => r.tiles[i]) ? '<p class="warn">赤い枠のマスは上書きされる</p>' : ''}
    </div></div>`;
}

// ── 技を選ぶ ──
function enemyPreview(id) {
  const d = ENEMIES[id];
  const rows = d.cycle.map((a, i) => `<li><span class="cd-chip">${a.wait}手</span>${a.fx.map((f) => { const v = fxView(f); return `<span class="fx ${v.cls}">${v.icon}${v.label}${v.tip ? `<small>${v.tip}</small>` : ''}</span>`; }).join('')}</li>`).join('');
  return `<div class="enemy-pre">${portrait(d.look)}<div><b>${d.name}</b><span class="hp-t">HP ${d.hp}</span><ol class="cycle">${rows}</ol></div></div>`;
}

function viewLoadout() {
  const r = S.run;
  const k = slots(r);
  if (!S.ui.sel.length) S.ui.sel = r.loadout.filter((x) => r.pool.includes(x)).slice(0, k);
  const boss = isBoss(r);
  return `<h2>${boss ? 'ボス戦 ─ ' : ''}${PHASE_TITLE.loadout}<small>${S.ui.sel.length} / ${k}</small></h2>
    <div class="loadout-wrap">
      <div class="enemies-pre"><div class="label">次の敵（行動はこの順にくり返す）</div>${currentEnemies(r).map(enemyPreview).join('')}</div>
      <div><div class="label">技（押して選ぶ）</div><div class="cards pool">${r.pool.map((id) => skillCard(id, `data-toggle="${id}"`, S.ui.sel.includes(id) ? `<span class="sel-badge">${S.ui.sel.indexOf(id) + 1}</span>` : '').replace('class="card skillcard"', `class="card skillcard ${S.ui.sel.includes(id) ? 'on' : ''}"`)).join('')}</div></div>
      <div class="side-board"><div class="label">床</div>${staticBoard(r.tiles)}</div>
    </div>
    <div class="row-btns"><button class="btn primary big" data-act="fight" ${S.ui.sel.length ? '' : 'disabled'}>戦う（Enter）</button></div>`;
}

function viewPickSkill() {
  const r = S.run;
  return `<h2>${PHASE_TITLE.pickSkill}</h2><p class="sub">ボスに勝った。HP +${r.lastHeal || 0}</p>
    <div class="cards">${r.offer.map((id, i) => skillCard(id, `data-pick="${i}"`)).join('')}</div>
    <div class="row-btns"><button class="btn" data-act="reroll" ${r.rerolls > 0 ? '' : 'disabled'}>引き直す（残り ${r.rerolls}）</button></div>`;
}

function viewPickRelic() {
  const r = S.run;
  return `<h2>${PHASE_TITLE.pickRelic}</h2><p class="sub">冒険の間ずっと効く</p>
    <div class="cards">${r.offer.map((id, i) => `<button class="card relic" data-pick="${i}"><div class="card-name">${RELICS[id].name}</div><div class="card-text">${RELICS[id].short}</div></button>`).join('')}</div>
    <div class="row-btns"><button class="btn" data-act="reroll" ${r.rerolls > 0 ? '' : 'disabled'}>引き直す（残り ${r.rerolls}）</button></div>`;
}

function viewEnd() {
  const r = S.run;
  const lost = r.phase === 'over';
  return `<div class="end ${lost ? 'lost' : 'won'}"><h2>${lost ? '倒れた…' : '試作はここまで'}</h2>
    <p>勝った戦い ${r.won}　覚えた技 ${r.pool.length}　レリック ${r.relics.length}</p>
    ${lost ? '' : '<p>章1 と 章2 の頭まで遊べる試作です。遊んでくださって、ありがとうございます。</p>'}
    <div class="side-board">${staticBoard(r.tiles)}</div>
    <div class="row-btns"><button class="btn primary" data-act="new">もう一度</button><button class="btn" data-act="title">タイトルへ</button></div></div>`;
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
  if (hp) hp.textContent = `HP ${s.hp}/${s.maxHp}`;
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
  const slot = S.ui.hoverSlot >= 0 ? S.ui.hoverSlot : bestSlot(s);
  if (slot < 0) return 0;
  const o = castOption(s, slot);
  return o ? o.mask : 0;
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
    if (t) inner += `<span class="thr-n">${t.cd}</span>`;
    if (i === s.pos) inner += `<span class="player">${PLAYER}</span>`;
    h += `<div class="${cls.join(' ')}" data-cell="${i}">${inner}</div>`;
  }
  el.innerHTML = h;
  const banner = document.getElementById('banner');
  banner.innerHTML = !S.ui.casted && S.run.won === 0 && !s.over
    ? '歩くと色が付く。札の形ができて、その上に立ったら <b>1〜3</b> か <b>Space</b> で放つ。<span class="b-red">赤いマス</span>には攻撃が来る'
    : '';
  banner.style.display = banner.innerHTML ? '' : 'none';
}

function drawEnemies(s) {
  const el = document.getElementById('enemies');
  el.innerHTML = s.enemies.map((e, k) => {
    const d = ENEMIES[e.id];
    const a = currentAction(e);
    const next = d.cycle[(e.ai + 1) % d.cycle.length];
    const fx = a.fx.map((f) => { const v = fxView(f); return `<span class="fx ${v.cls}">${v.icon}${v.label}${v.tip ? `<small>${v.tip}</small>` : ''}</span>`; }).join('');
    const nfx = next.fx.map((f) => fxView(f).icon).join('');
    const dead = e.hp <= 0;
    return `<button class="enemy ${k === s.target && !dead ? 'target' : ''} ${dead ? 'dead' : ''}" data-target="${k}" id="enemy-${k}">
      <div class="por">${portrait(d.look)}</div>
      <div class="e-main"><div class="e-name">${d.name}${e.block ? `<span class="e-block">${ICONS.guardE()}${e.block}</span>` : ''}</div>
      ${hpBar(e.hp, e.maxHp, 'enemy-hp')}
      ${dead ? '<div class="e-dead">倒した</div>' : `<div class="intent">${fx}<span class="cd ${e.cd <= 1 ? 'now' : ''}"><small>あと</small>${e.cd}</span></div><div class="e-next">次 ${nfx}</div>`}</div>
      ${k === s.target && !dead && s.enemies.length > 1 ? '<span class="tgt-tag">狙い</span>' : ''}
    </button>`;
  }).join('');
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
      st = `<div class="st ready">放てる ${parts.join(' ')}</div>${o.left ? `<div class="left">余り ${o.left}（+${Math.round(o.left * s.rules.leftoverRate * 100)}%）</div>` : ''}`;
    } else {
      const x = rs[i];
      st = `<div class="st">${x ? `あと <b>${x.d}</b> 手` : '6手以上'}</div>`;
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
    <div class="skills">${cards}</div>
    ${canSweep(s) && (s.rules.sweep) ? `<button class="btn sweep" data-act="sweep">${ICONS.broom()} 払う（E・1手${s.rules.sweepHeal ? `・HP+${Math.floor((paintCnt - 1) * s.rules.sweepHeal)}` : ''}）</button>` : ''}
    <p class="keys">WASD・矢印：歩く　1〜${s.skills.length}・Space：放つ　Tab：狙いを変える</p>`;
}
const countBits = (m) => { let c = 0; while (m) { m &= m - 1; c++; } return c; };

function drawResult() {
  const el = document.getElementById('result');
  if (!el) return;
  const s = S.battle;
  if (!S.ui.result) { el.innerHTML = ''; return; }
  const win = S.ui.result === 'win';
  const boss = isBoss(S.run);
  const heal = win ? Math.min(S.run.maxHp - s.hp, boss ? RUN.bossHeal : RUN.restHeal) : 0;
  el.innerHTML = `<div class="modal-wrap"><div class="modal result ${win ? 'won' : 'lost'}">
    <h2>${win ? '勝った' : '倒れた…'}</h2>
    <div class="res-grid"><span>手数</span><b>${s.turn}</b><span>与えた</span><b>${s.stats.dealt}</b><span>受けた</span><b>${s.stats.taken}</b>
    <span>範囲をよけた</span><b>${s.stats.areas ? `${s.stats.areas - s.stats.areaHits} / ${s.stats.areas}` : '-'}</b></div>
    ${win ? `<p>HP +${heal}</p>` : ''}
    <button class="btn primary big" data-act="afterBattle">${win ? '次へ（Enter）' : '結果へ'}</button></div></div>`;
}

// ── 戦いの行動と演出 ──
function doAct(a) {
  if (!S.battle || S.battle.over || S.ui.result) return;
  const r = act(S.battle, a);
  if (!r.ok) { SFX.blocked(); shake('board', 'nudge'); return; }
  S.battle = r.s;
  S.blog += a;
  if (r.ev.some((e) => e.t === 'cast')) S.ui.casted = true;
  S.ui.hoverSlot = -1;
  save();
  renderBattle(false);
  effects(r.ev);
  if (r.s.over) {
    setTimeout(() => { S.ui.result = r.s.over; drawResult(); (r.s.over === 'win' ? SFX.win : SFX.lose)(); }, 650);
  }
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
function floatAt(el, text, cls) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'float ' + cls;
  f.innerHTML = text;
  f.style.left = r.left + r.width / 2 + 'px';
  f.style.top = r.top + r.height * 0.35 + window.scrollY + 'px';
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
      case 'hurt': if (e.dmg > 0) { floatAt(me(), `−${e.dmg}`, 'f-hurt'); SFX.hurt(); shake('board'); } if (e.absorbed) floatAt(me(), `盾 ${e.absorbed}`, 'f-block'); break;
      case 'heal': if (e.amt > 0) { floatAt(me(), `+${e.amt}`, 'f-heal'); SFX.heal(); } break;
      case 'block': if (e.gain > 0) { floatAt(me(), `盾 +${e.gain}`, 'f-block'); SFX.block(); } break;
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
  }
  return out.join('　');
}

function afterBattle() {
  const res = S.ui.result;
  S.run = finishBattle(S.run, S.battle);
  S.battle = null;
  S.blog = '';
  S.ui.result = null;
  S.ui.sel = [];
  S.ui.ghost = null;
  S.ui.rot = 0;
  save();
  if (res !== 'win') { render(); return; }
  render();
}

// ── 入力 ──
function newRun() {
  S.run = createRun();
  S.battle = null; S.blog = ''; S.ui.sel = []; S.ui.ghost = null; S.ui.rot = 0; S.ui.result = null; S.ui.casted = false;
  S.screen = 'run';
  save();
  render();
}

function onAction(a, el) {
  SFX.click();
  switch (a) {
    case 'new': newRun(); break;
    case 'continue': if (loadRun()) { S.screen = 'run'; render(); } else newRun(); break;
    case 'help': S.screen = 'help'; render(); break;
    case 'title': S.screen = 'title'; S.ui.showSettings = false; render(); break;
    case 'settings': S.ui.showSettings = true; render(); break;
    case 'closeSettings': S.ui.showSettings = false; save(); render(); break;
    case 'quit': S.ui.showSettings = false; save(); S.screen = 'title'; render(); break;
    case 'reroll': S.run = reroll(S.run); save(); render(); break;
    case 'rotate': S.ui.rot++; render(); break;
    case 'placeHere': doPlace(); break;
    case 'backPick': S.run = backToPick(S.run); S.ui.ghost = null; save(); render(); break;
    case 'skipPlace': S.run = skipPlace(S.run); S.ui.ghost = null; save(); render(); break;
    case 'fight': startFight(); break;
    case 'sweep': doAct('_'); break;
    case 'afterBattle': afterBattle(); break;
    default: break;
  }
}

function doPlace() {
  const g = ghostFor(S.run);
  if (!g) return;
  S.run = place(S.run, S.ui.rot, g.ax, g.ay);
  S.ui.ghost = null;
  S.ui.rot = 0;
  SFX.place();
  save();
  render();
}

function startFight() {
  if (!S.ui.sel.length) return;
  S.run = startBattle(setLoadout(S.run, S.ui.sel));
  S.battle = createBattle(battleSetup(S.run));
  S.blog = '';
  S.ui.result = null;
  S.ui.sel = [];
  save();
  render();
}

app.addEventListener('click', (e) => {
  unlock();
  const t = e.target.closest('[data-act],[data-pick],[data-toggle],[data-cast],[data-target],[data-move],[data-cell]');
  if (!t || t.disabled) return;
  if (t.dataset.act) { onAction(t.dataset.act, t); t.blur(); return; }
  const p = S.run && S.run.phase;
  if (t.dataset.pick !== undefined) {
    const i = Number(t.dataset.pick);
    SFX.click();
    if (p === 'pickTile') { S.run = chooseTile(S.run, i); S.ui.ghost = [2, 2]; S.ui.rot = 0; }
    else if (p === 'pickSkill') S.run = chooseSkill(S.run, i);
    else if (p === 'pickRelic') S.run = chooseRelic(S.run, i);
    save();
    render();
    return;
  }
  if (t.dataset.toggle) {
    const id = t.dataset.toggle;
    const k = slots(S.run);
    if (S.ui.sel.includes(id)) S.ui.sel = S.ui.sel.filter((x) => x !== id);
    else if (S.ui.sel.length < k) S.ui.sel.push(id);
    else { S.ui.sel.shift(); S.ui.sel.push(id); }
    SFX.click();
    render();
    return;
  }
  if (t.dataset.cast !== undefined) { doAct(String(Number(t.dataset.cast) + 1)); t.blur(); return; }
  if (t.dataset.target !== undefined) { doAct('xyz'[Number(t.dataset.target)]); t.blur(); return; }
  if (t.dataset.move) { doAct(t.dataset.move); t.blur(); return; }
  if (t.dataset.cell !== undefined) {
    const i = Number(t.dataset.cell);
    if (p === 'battle' && S.battle) {
      const d = dirBetween(S.battle.pos, i);
      if (d) doAct(d);
    } else if (p === 'place') {
      const g = ghostFor(S.run);
      if (g && g.cells.includes(i)) doPlace();
      else { S.ui.ghost = [xOf(i), yOf(i)]; render(); }
    }
  }
});

app.addEventListener('mouseover', (e) => {
  const p = S.run && S.run.phase;
  if (p === 'place') {
    const c = e.target.closest('[data-cell]');
    if (!c) return;
    const i = Number(c.dataset.cell);
    if (!S.ui.ghost || S.ui.ghost[0] !== xOf(i) || S.ui.ghost[1] !== yOf(i)) { S.ui.ghost = [xOf(i), yOf(i)]; render(); }
  } else if (p === 'battle' && S.battle) {
    const c = e.target.closest('[data-cast]');
    const v = c ? Number(c.dataset.cast) : -1;
    if (v !== S.ui.hoverSlot) { S.ui.hoverSlot = v; drawBoard(S.battle); }
  }
});

app.addEventListener('input', (e) => {
  const k = e.target.dataset.set;
  if (!k) return;
  if (k === 'volume') { S.settings.volume = Number(e.target.value) / 100; setVolume(S.settings.volume); e.target.nextElementSibling.textContent = e.target.value; }
  else S.settings[k] = e.target.checked;
  save();
});

document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  unlock();
  const k = e.key;
  const p = S.run && S.screen === 'run' ? S.run.phase : null;
  if (S.ui.showSettings) { if (k === 'Escape') onAction('closeSettings'); return; }
  if (p === 'battle') {
    if (S.ui.result) { if (k === 'Enter' || k === ' ') { e.preventDefault(); afterBattle(); } return; }
    const dir = { w: 'W', W: 'W', ArrowUp: 'W', a: 'A', A: 'A', ArrowLeft: 'A', s: 'S', S: 'S', ArrowDown: 'S', d: 'D', D: 'D', ArrowRight: 'D' }[k];
    if (dir) { e.preventDefault(); doAct(dir); return; }
    if (k >= '1' && k <= '4') { doAct(k); return; }
    if (k === ' ') { e.preventDefault(); const b = bestSlot(S.battle); if (b >= 0) doAct(String(b + 1)); else SFX.blocked(); return; }
    if (k === 'Tab') {
      e.preventDefault();
      const s = S.battle;
      for (let j = 1; j <= s.enemies.length; j++) { const t = (s.target + j) % s.enemies.length; if (s.enemies[t].hp > 0) { doAct('xyz'[t]); break; } }
      return;
    }
    if (k === 'e' || k === 'E') { doAct('_'); return; }
  } else if (p === 'place') {
    const g = S.ui.ghost || [2, 2];
    const mv = { ArrowUp: [0, 1], w: [0, 1], ArrowDown: [0, -1], s: [0, -1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }[k];
    if (mv) { e.preventDefault(); S.ui.ghost = [Math.max(0, Math.min(N - 1, g[0] + mv[0])), Math.max(0, Math.min(N - 1, g[1] + mv[1]))]; render(); return; }
    if (k === 'r' || k === 'R') { S.ui.rot++; render(); return; }
    if (k === 'Enter') { e.preventDefault(); if (!S.ui.ghost) S.ui.ghost = [2, 2]; doPlace(); return; }
  } else if (p === 'loadout') {
    if (k === 'Enter') { e.preventDefault(); startFight(); }
  } else if (['pickTile', 'pickSkill', 'pickRelic'].includes(p)) {
    if (k >= '1' && k <= '3') { const b = app.querySelector(`[data-pick="${Number(k) - 1}"]`); if (b) b.click(); }
  }
});

// 起動
loadSettings();
render();
