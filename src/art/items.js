// 秘宝（32×32）と小さな印（16×16）のドット絵。物には顔を描かない。
import { sprite, useSprite } from './pixel.js';
import { P, K } from './monsters.js';

const RELIC = {
  ember(g) { // 残り火の筆
    g.path([[5, 28], [20, 12]], 1.3, P.wood).line(5, 27, 19, 12, P.woodL).line(7, 28, 21, 13, P.woodD);
    g.rect(3, 28, 5, 30, P.gold).p(4, 29, P.goldD);
    g.path([[20, 12], [23, 9]], 1.6, P.gold).line(21, 10, 23, 8, '#fff0b0').line(22, 12, 24, 10, P.goldD);
    g.poly([[22, 7], [25, 10], [30, 2], [29, 1]], '#1c1830').poly([[24, 7], [26, 8], [30, 2]], '#3a3250');
    return (o) => {
      o.p(29, 1, P.yellow).p(30, 2, P.orange).p(30, 1, P.yellow).p(28, 2, P.orange).p(29, 3, '#c2401a');
      for (const [x, y, c] of [[26, 2, P.orange], [31, 5, P.yellow], [27, 0, P.yellow], [24, 4, '#c2401a'], [31, 0, P.orange]]) o.p(x, y, c);
    };
  },
  tome(g) { // 四の書
    const C = '#7a2a3a';
    g.rect(24, 6, 27, 28, '#f2e6cf');
    for (const y of [9, 13, 17, 21, 25]) g.line(25, y, 27, y, '#c8b890');
    g.rect(6, 4, 25, 27, C).rect(4, 4, 7, 28, '#5a1a28');
    g.light(C, '#9a3a4a').shade(C, '#4a1420');
    g.rect(9, 7, 22, 24, '#8a3444').light('#8a3444', '#a8485a');
    for (const [x, y, c] of [[15, 9, P.ruby], [11, 15, P.blue], [19, 15, P.moss], [15, 20, P.yellow]]) g.rect(x, y, x + 1, y + 1, c).p(x, y, '#fff');
    g.line(15, 11, 15, 19, P.gold).line(12, 16, 18, 16, P.gold);
    for (const [x, y] of [[6, 4], [24, 4], [6, 27], [24, 27]]) g.rect(x - 1, y - 1, x, y, P.gold);
    for (const [x, c] of [[10, P.ruby], [14, P.blue], [18, P.mossL], [22, P.yellow]]) g.line(x, 28, x, 31, c);
  },
  eye(g) { // 見張りの目（目の形の石の首飾り）
    g.line(5, 1, 10, 6, P.gold).line(27, 1, 22, 6, P.gold).p(7, 3, P.goldL).p(25, 3, P.goldL);
    g.ellipse(16, 14, 11, 8, P.gold).light(P.gold, P.goldL).shade(P.gold, P.goldD);
    g.ellipse(16, 14, 8.5, 5.5, '#e8f8ff').ellipse(16, 14, 4.5, 4.5, P.blue).ellipse(16, 14, 2.6, 2.6, P.blueD).rect(16, 11, 16, 17, K).p(14, 12, '#ffffff').p(15, 12, '#d8f0ff');
    g.poly([[13, 22], [19, 22], [16, 30]], P.ruby).p(15, 24, '#ffb0c0').shade(P.ruby, '#a02844');
  },
  broom(g) { // 清めの箒
    g.path([[27, 2], [13, 18]], 1.1, P.wood).line(26, 2, 13, 17, P.woodL);
    g.poly([[3, 30], [8, 17], [17, 22], [13, 31]], '#d9b26a').shade('#d9b26a', '#a8823a');
    for (const [x0, y0, x1, y1] of [[5, 29], [8, 30], [11, 31]].map(([x, y], i) => [x, y, 10 + i * 2, 20 + i])) g.line(x0, y0, x1, y1, '#a8823a');
    g.path([[10, 18], [15, 21]], 1, P.gold).p(12, 18, P.goldL);
    return (o) => o.p(20, 25, '#ffffff').p(21, 24, P.blueL).p(19, 24, P.blueL).p(20, 23, P.blueL).p(20, 26, P.blueL).p(26, 18, P.blueL).p(4, 13, '#ffffff').p(28, 28, P.blueL);
  },
  cloak(g) { // 厚い外套
    const C = '#3a5a8a';
    g.poly([[9, 5], [23, 5], [29, 30], [3, 30]], C).ellipse(16, 6, 8, 4, C);
    g.light(C, '#5a80b8').shade(C, '#243a5e');
    g.poly([[12, 9], [20, 9], [22, 30], [10, 30]], '#8a2a3a').light('#8a2a3a', '#b04050');
    g.line(8, 12, 6, 28, '#243a5e').line(24, 12, 26, 28, '#243a5e');
    g.ellipse(16, 6, 8, 2.4, '#e8dcc8').p(10, 6, '#b8a88f').p(14, 7, '#b8a88f').p(19, 6, '#b8a88f').p(22, 7, '#b8a88f');
    g.ellipse(16, 9, 2, 2, P.gold).p(15, 8, P.goldL);
  },
  blood(g) { // 血の墨
    const G = '#3a1a24';
    g.rect(9, 13, 23, 28, G).ellipse(16, 13, 7, 2, G).rect(13, 8, 19, 12, G);
    g.rect(10, 17, 22, 27, '#b8202e').tint(10, 17, 22, 17, '#e0485a').shade('#b8202e', '#7a1420');
    g.rect(12, 4, 20, 8, P.wood).light(P.wood, P.woodL).shade(P.wood, P.woodD);
    g.rect(12, 20, 20, 25, '#f2e6cf').ellipse(16, 23, 1.4, 1.6, '#b8202e').p(16, 21, '#b8202e');
    g.line(10, 14, 10, 26, '#7a5a68').p(11, 9, '#7a5a68');
    g.line(23, 9, 23, 13, '#b8202e').p(24, 14, '#b8202e').p(24, 15, '#e0485a');
  },
  ink(g) { // 消えない墨（硯と、光る墨）
    g.rect(3, 17, 28, 27, P.stoneD).ellipse(16, 17, 12.5, 3, P.stoneD);
    g.light(P.stoneD, P.stone).shade(P.stoneD, P.stoneDD);
    g.ellipse(14, 18, 8, 2.6, '#6c5ce0').ellipse(13, 18, 4, 1.4, '#a898ff');
    g.rect(21, 3, 25, 17, '#1c1830').light('#1c1830', '#3a3250').rect(21, 7, 25, 10, P.gold).p(23, 8, P.goldL);
    return (o) => o.rect(9, 9, 17, 10, '#c7b8ff').rect(12, 11, 14, 14, '#c7b8ff').p(13, 9, '#ffffff').p(6, 13, '#a898ff').p(19, 12, '#a898ff').p(10, 6, '#e8e0ff');
  },
  vessel(g) { // 命の器（心の形の瓶）
    const G = '#f0d8e4';
    g.ellipse(11, 17, 6, 6, G).ellipse(21, 17, 6, 6, G).poly([[5, 19], [27, 19], [16, 30]], G).rect(14, 6, 18, 12, G);
    g.tint(0, 17, 31, 31, P.ruby, G).tint(0, 17, 31, 17, '#ff8aa0', P.ruby).shade(P.ruby, '#a02844');
    g.rect(13, 3, 19, 6, P.wood).rect(13, 10, 19, 11, P.gold).p(14, 10, P.goldL);
    g.p(8, 14, '#ffffff').p(9, 13, '#ffffff').p(8, 15, '#fff0f4').p(22, 22, '#ffb0c0');
    return (o) => o.p(26, 8, P.pinkL).p(28, 10, P.pinkL).p(4, 9, P.pinkL);
  },
};

// 小さな印（16×16）：効果マス・敵の行動・数の印
const ICON = {
  bolt(g) { g.poly([[9, 0], [2, 9], [7, 9], [5, 15], [13, 6], [8, 6], [11, 0]], '#ffcf3a').light('#ffcf3a', '#fff0a0').shade('#ffcf3a', '#c88a10'); },
  shield(g) { g.poly([[2, 2], [8, 0], [14, 2], [13, 10], [8, 15], [3, 10]], '#3f86d8').light('#3f86d8', '#7ab8ff').shade('#3f86d8', '#1f4a90').line(8, 2, 8, 12, '#a8d0ff'); },
  heart(g) { g.ellipse(4.8, 5.5, 3.4, 3.4, '#e0679a').ellipse(11.2, 5.5, 3.4, 3.4, '#e0679a').poly([[1, 7], [15, 7], [8, 15]], '#e0679a').shade('#e0679a', '#a8325e').p(4, 3, '#ffd0de').p(3, 4, '#ffd0de'); },
  hourglass(g) {
    g.poly([[4, 3], [11, 3], [8, 7], [11, 12], [4, 12], [7, 7]], '#e0d8ff').poly([[5, 4], [10, 4], [8, 6]], '#8a6ad8').poly([[5, 12], [10, 12], [8, 9]], '#8a6ad8').p(7, 8, '#8a6ad8');
    g.rect(2, 1, 13, 2, P.woodL).rect(2, 13, 13, 14, P.woodL).shade(P.woodL, P.woodD);
  },
  burst(g) {
    g.poly([[8, 0], [10, 5], [15, 3], [12, 8], [15, 13], [10, 11], [8, 15], [6, 11], [1, 13], [4, 8], [1, 3], [6, 5]], '#ff4a4a').shade('#ff4a4a', '#a01a1a');
    g.ellipse(8, 8, 2.4, 2.4, '#ffd84a').p(8, 8, '#fffbe0');
  },
  flame(g) { g.poly([[8, 0], [13, 7], [13, 11], [10, 15], [5, 15], [2, 11], [3, 6], [6, 8]], '#ff7a2a').shade('#ff7a2a', '#b83a10').poly([[8, 7], [11, 11], [10, 14], [6, 14], [5, 11]], '#ffd84a').p(8, 12, '#fff6c0'); },
  rock(g) { g.poly([[1, 14], [3, 6], [8, 2], [13, 5], [15, 12], [12, 15], [3, 15]], P.stone).light(P.stone, P.stoneL).shade(P.stone, P.stoneD).line(5, 8, 8, 10, P.stoneDD).line(8, 10, 12, 7, P.stoneDD); },
  sword(g) { g.line(14, 1, 5, 10, '#e8eef8').line(15, 1, 6, 10, '#a3adc8').line(14, 2, 6, 10, '#c8d0e0').line(3, 8, 8, 13, P.gold).line(4, 12, 1, 15, P.wood).p(2, 14, P.woodD); },
  guardE(g) { g.poly([[2, 2], [8, 0], [14, 2], [13, 10], [8, 15], [3, 10]], '#7fb0e8').light('#7fb0e8', '#c0dcff').shade('#7fb0e8', '#3e70a8'); },
  plus(g) { g.rect(6, 1, 9, 14, '#5ed06a').rect(1, 6, 14, 9, '#5ed06a').light('#5ed06a', '#a8f0b0').shade('#5ed06a', '#2a8a3a'); },
  broom(g) { g.line(14, 1, 7, 8, P.wood).poly([[1, 15], [4, 8], [9, 11], [7, 15]], '#d9b26a').shade('#d9b26a', '#a8823a').line(6, 8, 8, 10, P.gold); },
  delay(g) { g.ellipse(8, 8, 6.5, 6.5, '#b7a2f0').ellipse(8, 8, 4.8, 4.8, '#2a2050').line(8, 4, 8, 8, '#e8e0ff').line(8, 8, 11, 10, '#e8e0ff').p(8, 3, '#ffffff'); },
};

export const RELIC_IDS = Object.keys(RELIC);
export function relicPx(id, cls = 'relic-px px') {
  return RELIC[id] ? useSprite('pxr-' + id, sprite('r-' + id, 32, RELIC[id], 'px'), cls) : '';
}
export function iconPx(name, cls = 'ic px') {
  return ICON[name] ? useSprite('pxi-' + name, sprite('i-' + name, 16, ICON[name], 'px'), cls) : '';
}
export const ICON_NAMES = Object.keys(ICON);
