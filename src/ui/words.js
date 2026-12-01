// 画面の言葉（短く）。言葉の表は docs/plan.md
import { ICONS } from './art.js';

const AIM = {
  prow: '自分の行', pcol: '自分の列', plus: '自分の行と列', around: '自分のまわり', here: '今いるマス',
  ring: '外周', center: '内側', corners: '四隅', half: '自分の側', checker: '市松', cells: '決まったマス',
};
export function aimName(at) {
  if (!at) return '';
  const [k, arg] = at.split(':');
  if (k === 'row') return arg.split(',').map((v) => `${Number(v) + 1}行目`).join('・');
  if (k === 'col') return arg.split(',').map((v) => `${Number(v) + 1}列目`).join('・');
  return AIM[k] || k;
}

// 行動の効果1つ → { icon, label, cls }。mul は敵のダメージの倍（怒り・挑戦の階）。raged のときだけ色を変える
export function fxView(f, mul = 1, raged = false) {
  const rage = raged ? ' raged' : '';
  switch (f.k) {
    case 'hit': return { icon: ICONS.sword(), label: `打つ ${Math.round(f.dmg * mul)}`, cls: 'fx-hit' + rage, tip: 'よけられない' };
    case 'area': return { icon: ICONS.burst(), label: `範囲 ${Math.round(f.dmg * mul)}`, cls: 'fx-area' + rage, tip: aimName(f.at) };
    case 'fire': return { icon: ICONS.flame(), label: '炎', cls: 'fx-fire', tip: aimName(f.at) };
    case 'rock': return { icon: ICONS.rock(), label: '岩', cls: 'fx-rock', tip: aimName(f.at) };
    case 'guard': return { icon: ICONS.guardE(), label: `守る ${f.block}`, cls: 'fx-guard', tip: '' };
    case 'heal': return { icon: ICONS.plus(), label: `治す ${f.amt}`, cls: 'fx-heal', tip: '' };
    default: return { icon: '', label: f.k, cls: '', tip: '' };
  }
}

export const PHASE_TITLE = {
  pickStart: '始めの技を1つ選ぶ',
  pickTile: '効果マスを1つ選ぶ',
  place: '床に置く',
  loadout: '持ち込む技を選ぶ',
  pickSkill: '新しい技を1つ覚える',
  pickRelic: '秘宝を1つ選ぶ',
};
