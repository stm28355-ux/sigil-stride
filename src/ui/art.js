// 絵：アイコンと敵・自分の顔（SVG の文字列）。種類は色と形の2つで分ける。
const svg = (body, vb = '0 0 24 24', cls = '') => `<svg class="ic ${cls}" viewBox="${vb}" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  // 効果マス
  bolt: (c = '#e0a526') => svg(`<path d="M13.5 2 5 13.2h5.6L9.8 22 19 10.4h-5.7z" fill="${c}" stroke="#4a3405" stroke-width="1.2" stroke-linejoin="round"/>`),
  shield: (c = '#3f86d8') => svg(`<path d="M12 2.5 4.5 5.3v6.1c0 4.9 3.2 8.6 7.5 10.1 4.3-1.5 7.5-5.2 7.5-10.1V5.3z" fill="${c}" stroke="#0e2b4f" stroke-width="1.2" stroke-linejoin="round"/><path d="M12 5.5v13" stroke="#ffffff88" stroke-width="1.4"/>`),
  heart: (c = '#e0679a') => svg(`<path d="M12 20.5s-7.8-4.6-8.6-10.1C2.8 6.6 5.3 4 8.1 4c1.8 0 3.1 1 3.9 2.3C12.8 5 14.1 4 15.9 4c2.8 0 5.3 2.6 4.7 6.4-.8 5.5-8.6 10.1-8.6 10.1z" fill="${c}" stroke="#5a1730" stroke-width="1.2" stroke-linejoin="round"/>`),
  hourglass: (c = '#8a6ad8') => svg(`<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/><path d="M9.5 18.5h5L12 15z" fill="${c}"/>`),
  // 罠と敵の行動
  flame: (c = '#ff8a2a') => svg(`<path d="M12 2.5c.6 3.7 5.5 5.6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.9 1.6-4.4 2.6-5.7.3 1.6 1 2.6 2 3 .1-3.3-.3-5.7.9-8.3z" fill="${c}" stroke="#5a2300" stroke-width="1.1" stroke-linejoin="round"/><path d="M12 13c1.4 1.4 2.4 2.4 2.4 3.8a2.4 2.4 0 0 1-4.8 0c0-1.1.8-1.9 1.4-2.5z" fill="#ffd15a"/>`),
  rock: (c = '#9aa0ad') => svg(`<path d="M4 18.5 6.5 9l5-4.5 5.5 3 3 7-2.5 4z" fill="${c}" stroke="#2c2f37" stroke-width="1.3" stroke-linejoin="round"/><path d="M6.5 9l4 3 6.5-4.5M10.5 12l-1 7" fill="none" stroke="#2c2f3788" stroke-width="1.1"/>`),
  sword: (c = '#e8e2d0') => svg(`<path d="M19.5 3.5 10 13l1 1 9.5-9.5zM8 13.5l2.5 2.5M6.5 15l2.5 2.5-3 3-2.5-2.5z" fill="${c}" stroke="#3a3326" stroke-width="1.3" stroke-linejoin="round"/>`),
  burst: (c = '#ff5a5a') => svg(`<path d="M12 2l2 6 6-2-3 5.5 5 2.5-6 1.5 1 6-5-3.5L7 22l1-6-6-1.5 5-2.5L4 6l6 2z" fill="${c}" stroke="#4d0b0b" stroke-width="1.1" stroke-linejoin="round"/>`),
  guardE: (c = '#7fb0e8') => svg(`<path d="M12 2.5 4.5 5.3v6.1c0 4.9 3.2 8.6 7.5 10.1 4.3-1.5 7.5-5.2 7.5-10.1V5.3z" fill="${c}" stroke="#0e2b4f" stroke-width="1.2"/>`),
  plus: (c = '#7ee08a') => svg(`<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z" fill="${c}" stroke="#12401a" stroke-width="1.1"/>`),
  broom: (c = '#d9b26a') => svg(`<path d="M17.5 2.5 11 11" stroke="#7a5a2a" stroke-width="2" stroke-linecap="round"/><path d="M11 11l-5.5 2.5L3 21l7.5-2.5L13 13z" fill="${c}" stroke="#4a3515" stroke-width="1.1" stroke-linejoin="round"/>`),
  delay: (c = '#b7a2f0') => svg(`<circle cx="12" cy="12" r="8.5" fill="none" stroke="${c}" stroke-width="2.2"/><path d="M12 7v5.5l3.5 2" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`),
  speaker: () => svg(`<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`),
  gear: () => svg(`<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`),
};

export const TILE_ICON = { power: 'bolt', guard: 'shield', mend: 'heart', slow: 'hourglass' };

// 自分（小さな印の魔法使い）
export const PLAYER = svg(`
  <path d="M32 6 18 34h28z" fill="#6c5ce0" stroke="#231a5a" stroke-width="2.2" stroke-linejoin="round"/>
  <circle cx="32" cy="40" r="15" fill="#f4e4c8" stroke="#3a2a14" stroke-width="2.2"/>
  <path d="M15 33h34" stroke="#231a5a" stroke-width="3.2" stroke-linecap="round"/>
  <circle cx="26.5" cy="41" r="2.6" fill="#1d1a2a"/><circle cx="37.5" cy="41" r="2.6" fill="#1d1a2a"/>
  <path d="M28 47.5q4 2.6 8 0" fill="none" stroke="#1d1a2a" stroke-width="2" stroke-linecap="round"/>
  <circle cx="32" cy="9" r="3" fill="#ffd34d"/>`, '0 0 64 64', 'player-svg');

const eyes = (x1, x2, y, r = 3.2) => `<circle cx="${x1}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x1 + 0.8}" cy="${y + 0.6}" r="${r * 0.55}" fill="#151515"/><circle cx="${x2 + 0.8}" cy="${y + 0.6}" r="${r * 0.55}" fill="#151515"/>`;

const LOOKS = {
  slime: `<path d="M8 50c0-18 10-34 24-34s24 16 24 34c0 4-4 6-8 6H16c-4 0-8-2-8-6z" fill="#5fcf7a" stroke="#1d4a26" stroke-width="2.4"/><path d="M18 26c3-4 7-6 11-6" stroke="#c9f5d2" stroke-width="3" fill="none" stroke-linecap="round"/>${eyes(24, 40, 38, 4)}<path d="M27 47q5 3 10 0" stroke="#1d4a26" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
  lizard: `<path d="M10 44c4-14 14-22 26-22 10 0 18 6 18 16 0 8-6 14-16 14H18c-5 0-9-3-8-8z" fill="#e2683c" stroke="#4d1a08" stroke-width="2.4"/><path d="M36 22c2-6 6-10 10-10M28 23c0-6 2-10 6-12" stroke="#ffb23c" stroke-width="3" fill="none" stroke-linecap="round"/>${eyes(30, 44, 35, 3.6)}<path d="M30 45h14" stroke="#4d1a08" stroke-width="2.2" stroke-linecap="round"/><circle cx="16" cy="44" r="2" fill="#ffd15a"/>`,
  golem: `<path d="M12 54V24l8-10h24l8 10v30z" fill="#9aa0ad" stroke="#2c2f37" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 34h40M22 14l-2 10M42 14l2 10" stroke="#2c2f3766" stroke-width="2"/>${eyes(25, 39, 28, 3.6)}<path d="M24 44h16" stroke="#2c2f37" stroke-width="3" stroke-linecap="round"/><circle cx="46" cy="48" r="2.5" fill="#6fd0a0"/>`,
  bat: `<path d="M32 20c-6 0-9 6-9 12s3 12 9 12 9-6 9-12-3-12-9-12z" fill="#7a5ab0" stroke="#24123f" stroke-width="2.2"/><path d="M23 30C16 22 8 24 4 30c5 0 8 3 8 7 3-3 7-4 11-2zM41 30c7-8 15-6 19 0-5 0-8 3-8 7-3-3-7-4-11-2z" fill="#5b3f8a" stroke="#24123f" stroke-width="2.2" stroke-linejoin="round"/><path d="M26 20l2-6 3 6M38 20l-2-6-3 6" fill="#7a5ab0" stroke="#24123f" stroke-width="2"/>${eyes(28, 36, 30, 2.8)}<path d="M29 37l1.5 2.5L32 37l1.5 2.5L35 37" stroke="#fff" stroke-width="1.6" fill="none"/>`,
  warden: `<path d="M14 56V22c0-10 8-16 18-16s18 6 18 16v34z" fill="#3b3f6e" stroke="#12142e" stroke-width="2.4"/><path d="M20 24h24v14H20z" fill="#1a1c38"/><circle cx="32" cy="16" r="4" fill="#ffd34d" stroke="#5a4206" stroke-width="1.6"/>${eyes(26, 38, 31, 3.4).replaceAll('#fff', '#ffe27a')}<path d="M20 46h24M24 52h16" stroke="#8b90d8" stroke-width="2.4" stroke-linecap="round"/><path d="M8 30l6-4M56 30l-6-4" stroke="#8b90d8" stroke-width="2.4" stroke-linecap="round"/>`,
  wisp: `<path d="M32 8c4 8 18 14 18 28a18 18 0 0 1-36 0c0-8 6-12 8-18 2 5 5 7 7 7-1-7 0-12 3-17z" fill="#5ab4ff" stroke="#0c2e55" stroke-width="2.4" stroke-linejoin="round"/><path d="M32 30c4 4 7 7 7 11a7 7 0 0 1-14 0c0-3 2-5 4-7z" fill="#d6f0ff"/>${eyes(26, 38, 38, 3)}`,
  knight: `<path d="M18 56V30c0-10 6-18 14-18s14 8 14 18v26z" fill="#e8e2d0" stroke="#3a3326" stroke-width="2.4"/><path d="M18 30h28v8H18z" fill="#3a3326"/>${eyes(26, 38, 34, 2.6).replaceAll('#fff', '#ff6a5a')}<path d="M32 12V4M27 6h10" stroke="#c03a2a" stroke-width="3" stroke-linecap="round"/><path d="M24 46h16M24 51h16" stroke="#3a332666" stroke-width="2"/>`,
};

export function portrait(look) {
  return svg(LOOKS[look] || LOOKS.slime, '0 0 64 64', 'portrait');
}
