// 絵：ドット絵（src/art）を画面に渡す所。種類は色と形の2つで分ける。
// 敵・自分・秘宝は 32×32、効果マスや敵の行動の印は 16×16。歯車とスピーカーだけは線の絵（設定の印）。
import { portraitPx, playerPx } from '../art/monsters.js';
import { iconPx, relicPx } from '../art/items.js';

const svg = (body, vb = '0 0 24 24', cls = '') => `<svg class="ic ${cls}" viewBox="${vb}" aria-hidden="true">${body}</svg>`;
const px = (name) => () => iconPx(name);

export const ICONS = {
  // 効果マス
  bolt: px('bolt'), shield: px('shield'), heart: px('heart'), hourglass: px('hourglass'),
  // 罠と敵の行動
  flame: px('flame'), rock: px('rock'), sword: px('sword'), burst: px('burst'), guardE: px('guardE'), plus: px('plus'), broom: px('broom'), delay: px('delay'),
  speaker: () => svg(`<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`),
  gear: () => svg(`<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`),
};

export const TILE_ICON = { power: 'bolt', guard: 'shield', mend: 'heart', slow: 'hourglass' };

// 自分（印の魔法使い）
export const PLAYER = playerPx();

export function portrait(look) {
  return portraitPx(look);
}
export function relicIcon(id) {
  return relicPx(id);
}
