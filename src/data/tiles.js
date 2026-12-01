// 効果マス（床に置く物）。種類は色と形（絵）の2つで見分ける。
export const TILE_TYPES = {
  power: { name: '力', color: '#e0a526', icon: 'bolt', short: '形に入ると 強さ＋' },
  guard: { name: '盾', color: '#3f86d8', icon: 'shield', short: '形に入ると 盾＋' },
  mend: { name: '癒', color: '#e0679a', icon: 'heart', short: '形に入ると 回復' },
  slow: { name: '時', color: '#8a6ad8', icon: 'hourglass', short: '形に入ると 敵が1手遅れる' },
};

// かけら：種類・形・1マスあたりの値。大きいかけらほど1マスあたりは弱い。
export const PIECES = {
  power1: { t: 'power', art: ['#'], v: 0.5 },
  power2: { t: 'power', art: ['##'], v: 0.3 },
  power3: { t: 'power', art: ['###'], v: 0.2 },
  powerL: { t: 'power', art: ['#.', '##'], v: 0.2 },
  guard1: { t: 'guard', art: ['#'], v: 4 },
  guard2: { t: 'guard', art: ['##'], v: 2 },
  guardL: { t: 'guard', art: ['#.', '##'], v: 2 },
  mend1: { t: 'mend', art: ['#'], v: 2 },
  mend2: { t: 'mend', art: ['##'], v: 1 },
  slow1: { t: 'slow', art: ['#'], v: 1 },
  slow2: { t: 'slow', art: ['##'], v: 1 },
};

// 値の見せ方（力は %、ほかは数）
export function tileValueText(t) {
  if (!t) return '';
  if (t.t === 'power') return '+' + Math.round(t.v * 100) + '%';
  if (t.t === 'slow') return '1手';
  return '+' + t.v;
}
