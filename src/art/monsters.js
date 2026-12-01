// 敵と自分のドット絵（32×32）。暗い迷宮の、かっこいい寄り（人と決めた見本 A）。
// 生き物には顔を描く（光る目・黒目に白い光）。太い縁取りと、光と影の2段。
import { sprite, useSprite } from './pixel.js';

export const K = '#0d0b17';
export const P = {
  moss: '#4f9a3c', mossL: '#7cc95a', mossD: '#2f6a2a', mossDD: '#1f4a20',
  red: '#d8442c', redL: '#f0703a', redD: '#8e2418', orange: '#ff8a2a', yellow: '#ffd84a', belly: '#f0b060',
  stone: '#8a8f9e', stoneL: '#b5bac6', stoneD: '#5c6170', stoneDD: '#3e4250',
  glow: '#7ff3ff', glowL: '#d8fcff',
  bone: '#e6dcc0', boneD: '#b3a585', boneDD: '#7e7058',
  purple: '#6a4ab8', purpleL: '#9a78e0', purpleD: '#3e2a78', violet: '#c7b8ff',
  iron: '#6b7491', ironL: '#a3adc8', ironD: '#434a64',
  gold: '#e2b24a', goldL: '#ffe08a', goldD: '#a07626',
  wood: '#8a5a32', woodL: '#b07a48', woodD: '#5e3a1e',
  blue: '#4aa8ff', blueL: '#a8e0ff', blueD: '#1f5aa8', white: '#f4fbff',
  cloud: '#5a6278', cloudL: '#8a93ab', cloudD: '#363b4e',
  shadow: '#272038', shadowL: '#4e4478',
  crystal: '#8fcbe6', crystalL: '#d8f3ff', crystalD: '#4f86a6',
  skin: '#f4e4c8', skinD: '#d8bf9a', pink: '#e0679a', pinkL: '#ffd0de', ruby: '#e84a6a',
  cloth: '#3a2a6a', clothL: '#5a4598', green: '#3e5a3a', greenL: '#5e8a52', void: '#2a1846', voidM: '#4b2a7a', voidL: '#7c4fc0',
};

const DRAW = {
  // ── 第1章 苔の回廊 ──
  slime(g) {
    g.ellipse(16, 21, 12, 8.5, P.moss).rect(6, 26, 26, 29, P.moss);
    g.light(P.moss, P.mossL).shade(P.moss, P.mossD).tint(4, 27, 28, 30, P.mossD, P.moss);
    g.ellipse(10, 16, 2.2, 1.4, '#b4ef8a');
    for (const [x0, y0, x1, y1] of [[9, 14, 8, 11], [12, 13, 12, 10], [16, 13, 17, 10], [20, 13, 21, 11], [24, 15, 25, 13]]) g.line(x0, y0, x1, y1, P.mossDD);
    g.p(22, 11, P.pink).p(21, 11, P.pinkL).p(23, 11, P.pinkL).p(22, 10, P.pinkL).p(22, 12, P.pinkL).p(22, 11, P.goldL);
    g.rect(11, 19, 12, 21, K).p(11, 19, '#fff').rect(19, 19, 20, 21, K).p(19, 19, '#fff');
    g.line(14, 24, 18, 24, P.mossDD).p(13, 23, P.mossDD).p(19, 23, P.mossDD);
  },
  lizard(g) {
    g.path([[22, 24], [27, 22], [29, 17], [27, 12]], 1.6, P.red);
    g.ellipse(27, 9, 2.6, 3.4, P.orange).ellipse(27, 10, 1.4, 2, P.yellow).p(27, 5, P.orange).p(26, 6, P.orange).p(28, 6, P.orange);
    g.ellipse(15, 22, 9, 5, P.red).ellipse(7, 18, 5.5, 4, P.red).rect(1, 18, 4, 20, P.red);
    g.rect(9, 26, 11, 29, P.red).rect(19, 26, 21, 29, P.red);
    g.light(P.red, P.redL).shade(P.red, P.redD);
    g.tint(7, 24, 22, 27, P.belly, P.red).rect(8, 29, 11, 29, P.redD).rect(18, 29, 21, 29, P.redD);
    for (const x of [10, 13, 16, 19]) g.p(x, 16, P.orange).p(x + 1, 17, P.orange).p(x, 15, P.yellow);
    g.rect(6, 16, 7, 17, P.yellow).p(7, 16, K).p(7, 17, K);
    g.p(2, 18, P.redD).line(1, 20, 5, 20, P.redD);
    return (o) => o.p(0, 15, P.orange).p(1, 14, P.yellow).p(0, 13, P.orange);
  },
  golem(g) {
    g.rect(9, 14, 23, 27, P.stone).rect(11, 4, 21, 13, P.stone).rect(3, 14, 8, 24, P.stone).rect(24, 14, 29, 24, P.stone);
    g.rect(2, 24, 8, 28, P.stone).rect(24, 24, 30, 28, P.stone).rect(10, 28, 14, 31, P.stone).rect(18, 28, 22, 31, P.stone);
    g.light(P.stone, P.stoneL).shade(P.stone, P.stoneD);
    g.line(13, 16, 15, 19, P.stoneDD).line(20, 22, 22, 25, P.stoneDD).line(5, 17, 6, 20, P.stoneDD).line(26, 25, 28, 27, P.stoneDD);
    g.line(14, 20, 18, 20, P.glow).line(16, 18, 16, 23, P.glow).p(16, 20, P.glowL);
    g.rect(12, 7, 15, 7, P.stoneDD).rect(17, 7, 20, 7, P.stoneDD).rect(13, 8, 14, 8, P.glow).rect(18, 8, 19, 8, P.glow);
    g.line(14, 11, 18, 11, P.stoneDD);
    g.rect(11, 4, 15, 4, P.mossL).p(12, 5, P.moss).p(3, 14, P.moss).p(4, 14, P.mossL).p(28, 14, P.moss).p(29, 15, P.moss);
  },
  bat(g) { // 羽虫
    g.ellipse(8, 12, 7, 5, '#b8e2f0').ellipse(24, 12, 7, 5, '#b8e2f0').ellipse(9, 20, 5, 3.5, '#9cd0e4').ellipse(23, 20, 5, 3.5, '#9cd0e4');
    g.line(3, 10, 13, 14, '#6aa0b8').line(6, 7, 13, 13, '#6aa0b8').line(29, 10, 19, 14, '#6aa0b8').line(26, 7, 19, 13, '#6aa0b8');
    g.line(5, 21, 13, 18, '#6aa0b8').line(27, 21, 19, 18, '#6aa0b8');
    const B = '#5a3a7a';
    g.ellipse(16, 16, 3.5, 5, B).ellipse(16, 25, 2.6, 5, B).ellipse(16, 8, 4, 3.4, B);
    g.light(B, '#7a5aa0').shade(B, '#3a2252');
    g.rect(14, 23, 18, 23, P.gold).rect(14, 26, 18, 26, P.gold);
    g.ellipse(13.5, 8, 1.6, 1.6, '#e8403a').ellipse(18.5, 8, 1.6, 1.6, '#e8403a').p(13, 7, '#ffb0a0').p(18, 7, '#ffb0a0');
    g.line(14, 5, 11, 1, B).line(18, 5, 21, 1, B).p(11, 1, P.gold).p(21, 1, P.gold);
    g.p(15, 11, P.bone).p(17, 11, P.bone);
  },
  shroom(g) {
    const C = '#9a3ac8';
    g.ellipse(16, 12, 13, 8, C).clear(0, 16, 31, 31);
    g.light(C, '#c06ae8').shade(C, '#62208a');
    g.rect(5, 15, 27, 16, '#5a2078');
    for (const [x, y, rx, ry] of [[10, 8, 2, 1.5], [19, 6, 2.5, 1.8], [24, 11, 1.6, 1.3], [14, 12, 1.3, 1], [6, 12, 1.2, 1]]) g.ellipse(x, y, rx, ry, '#f0d0ff');
    g.rect(11, 17, 21, 27, '#e8dcc8').ellipse(16, 28, 7, 2.5, '#e8dcc8');
    g.shade('#e8dcc8', '#b8a88f');
    g.line(12, 19, 14, 20, K).line(20, 19, 18, 20, K).rect(13, 21, 14, 22, K).p(13, 21, '#fff').rect(18, 21, 19, 22, K).p(18, 21, '#fff');
    g.line(14, 25, 18, 25, K).p(15, 26, '#fff').p(17, 26, '#fff');
    return (o) => o.p(3, 4, '#c890f0').p(28, 3, '#c890f0').p(29, 19, '#c890f0').p(2, 21, '#c890f0').p(27, 25, '#e0b8ff');
  },
  warden(g) { // 印の番人（ボス）
    g.poly([[6, 14], [26, 14], [29, 31], [3, 31]], P.cloth).shade(P.cloth, '#241a48');
    g.line(28, 2, 28, 30, P.wood).poly([[26, 4], [31, 1], [31, 8], [28, 7]], P.ironL);
    g.rect(9, 15, 23, 29, P.iron).ellipse(9, 15, 4, 3, P.iron).ellipse(23, 15, 4, 3, P.iron);
    g.rect(10, 4, 22, 13, P.iron).ellipse(16, 6, 6, 4, P.iron);
    g.light(P.iron, P.ironL).shade(P.iron, P.ironD);
    g.rect(15, 0, 17, 3, P.gold).p(16, 0, P.goldL);
    g.rect(11, 7, 21, 8, K).rect(15, 8, 17, 12, K).p(12, 7, P.glow).p(13, 7, P.glowL).p(19, 7, P.glowL).p(20, 7, P.glow);
    g.ellipse(16, 22, 7.5, 7.5, P.gold).ellipse(16, 22, 6, 6, '#2a2e58');
    g.line(13, 20, 19, 20, P.glow).line(16, 20, 16, 25, P.glow).p(16, 20, P.glowL).p(13, 19, P.glow).p(19, 19, P.glow);
    g.rect(10, 30, 14, 31, P.ironD).rect(18, 30, 22, 31, P.ironD);
  },
  treant(g) { // 苔の大樹（ボス）
    g.ellipse(16, 9, 14, 8, P.moss).ellipse(6, 11, 6, 5, P.moss).ellipse(26, 11, 6, 5, P.moss).ellipse(16, 4, 8, 4, P.moss);
    g.light(P.moss, P.mossL).shade(P.moss, P.mossD);
    g.poly([[9, 31], [11, 15], [21, 15], [23, 31]], P.wood);
    g.path([[10, 18], [5, 15], [2, 17]], 1, P.wood).path([[22, 18], [27, 15], [30, 17]], 1, P.wood);
    g.path([[9, 30], [4, 31]], 1, P.wood).path([[23, 30], [28, 31]], 1, P.wood);
    g.light(P.wood, P.woodL).shade(P.wood, P.woodD);
    g.line(12, 22, 12, 29, P.woodD).line(20, 21, 21, 29, P.woodD);
    g.rect(12, 18, 14, 19, K).p(13, 18, '#d8ff6a').rect(18, 18, 20, 19, K).p(19, 18, '#d8ff6a');
    g.line(11, 17, 14, 17, P.woodD).line(18, 17, 21, 17, P.woodD);
    g.ellipse(16, 24, 3, 1.6, K).p(15, 23, P.woodL).p(17, 23, P.woodL);
    g.line(8, 15, 8, 19, P.mossD).line(24, 15, 24, 20, P.mossD).line(15, 15, 15, 16, P.mossD);
    g.p(10, 5, P.pinkL).p(22, 4, P.pinkL).p(27, 9, P.pinkL).p(5, 9, P.goldL).p(17, 2, P.goldL);
  },
  // ── 第2章 骨の書庫 ──
  wisp(g) { // 鬼火
    g.ellipse(16, 19, 8, 8, P.blue).poly([[8, 18], [11, 4], [14, 11], [17, 1], [20, 10], [24, 5], [24, 19]], P.blue).poly([[10, 24], [16, 31], [22, 24]], P.blue);
    g.shade(P.blue, P.blueD);
    g.ellipse(16, 20, 5.5, 5.5, P.blueL).ellipse(16, 21, 3, 3, P.white);
    g.rect(12, 17, 13, 19, K).p(12, 17, '#fff').rect(19, 17, 20, 19, K).p(19, 17, '#fff');
    g.rect(15, 22, 17, 23, K);
    return (o) => o.p(5, 8, P.blueL).p(27, 12, P.blueL).p(25, 1, P.white).p(4, 16, P.blue);
  },
  knight(g) { // 骨の騎士
    g.poly([[1, 17], [9, 16], [10, 24], [6, 30], [2, 25]], '#b8333f').shade('#b8333f', '#7c1f2a');
    g.line(5, 17, 6, 28, P.gold).line(2, 21, 9, 21, P.gold);
    g.rect(27, 6, 28, 24, P.ironL).rect(28, 6, 28, 24, P.iron).p(27, 5, P.ironL);
    g.rect(24, 25, 31, 26, P.gold).rect(27, 27, 28, 30, P.wood).p(27, 31, P.gold).p(28, 31, P.gold);
    g.poly([[9, 18], [24, 18], [23, 30], [10, 30]], P.iron);
    g.ellipse(9, 19, 3.4, 2.6, P.ironL).ellipse(24, 19, 3.4, 2.6, P.ironL);
    g.shade(P.iron, P.ironD).tint(16, 19, 17, 29, P.ironD, P.iron);
    g.rect(12, 21, 21, 21, P.boneD).rect(12, 24, 21, 24, P.boneD).rect(13, 27, 20, 27, P.boneD);
    g.rect(10, 28, 23, 29, '#7c1f2a');
    g.ellipse(16, 9, 8, 7.5, P.iron).light(P.iron, P.ironL).shade(P.iron, P.ironD);
    g.rect(15, 0, 17, 3, '#b8333f').p(18, 1, '#b8333f').p(19, 0, '#b8333f');
    g.rect(11, 8, 21, 15, P.bone).tint(19, 8, 21, 15, P.boneD, P.bone);
    g.rect(12, 9, 14, 11, K).rect(18, 9, 20, 11, K).p(13, 10, P.glow).p(19, 10, P.glow).p(13, 9, P.glowL).p(19, 9, P.glowL);
    g.p(16, 12, K).p(15, 13, P.boneDD).p(17, 13, P.boneDD);
    g.rect(12, 14, 20, 15, P.bone);
    for (const x of [13, 15, 17, 19]) g.rect(x, 14, x, 15, P.boneDD);
    g.rect(11, 16, 21, 17, P.ironD);
  },
  archer(g) { // 骨の弓兵
    g.rect(23, 4, 25, 13, P.woodD).p(23, 3, P.red).p(25, 2, P.red).p(24, 3, P.boneD);
    g.poly([[8, 10], [16, 2], [24, 10], [25, 31], [7, 31]], P.green);
    g.light(P.green, P.greenL).shade(P.green, '#26382a');
    g.ellipse(16, 11, 5, 4.5, P.bone).rect(13, 14, 19, 16, P.bone).shade(P.bone, P.boneD);
    g.rect(13, 10, 14, 12, K).p(13, 11, '#ff6a5a').rect(18, 10, 19, 12, K).p(18, 11, '#ff6a5a');
    g.p(16, 13, K).line(14, 15, 18, 15, P.boneDD).p(15, 16, P.boneDD).p(17, 16, P.boneDD);
    g.path([[6, 5], [3, 11], [3, 21], [6, 27]], 0.7, P.wood).line(6, 5, 6, 27, P.bone);
    g.line(2, 18, 23, 18, P.woodL).p(1, 18, P.ironL).p(2, 17, P.ironL).p(2, 19, P.ironL).p(23, 17, P.red).p(23, 19, P.red).p(24, 18, P.red);
    g.rect(5, 17, 7, 19, P.bone).rect(20, 17, 22, 19, P.bone);
    g.line(16, 20, 16, 30, '#26382a');
  },
  book(g) { // 飛ぶ書
    g.poly([[1, 9], [15, 13], [15, 28], [1, 24]], P.purple).poly([[30, 9], [17, 13], [17, 28], [30, 24]], P.purple);
    g.shade(P.purple, P.purpleD);
    g.poly([[3, 9], [15, 12], [15, 26], [3, 22]], '#f2e6cf').poly([[28, 9], [17, 12], [17, 26], [28, 22]], '#f2e6cf');
    g.rect(15, 12, 16, 28, P.purpleD);
    g.line(5, 13, 13, 15, '#b8a888').line(5, 16, 13, 18, '#b8a888').line(5, 19, 13, 21, '#b8a888');
    g.line(19, 15, 26, 13, '#b8a888').line(19, 18, 26, 16, '#b8a888');
    g.ellipse(22, 19, 4, 2.8, '#fff').ellipse(22, 19, 1.6, 1.6, '#e8304a').rect(22, 18, 22, 20, K).p(21, 18, '#ffc0c8').line(18, 16, 26, 15, P.purpleD);
    // 下の縁に牙（本が噛みつく）
    for (const [x, y] of [[5, 22], [8, 23], [11, 24], [20, 24], [23, 23], [26, 22]]) g.p(x, y, '#fff').p(x, y - 1, '#fff');
    g.p(1, 9, P.gold).p(1, 24, P.gold).p(30, 9, P.gold).p(30, 24, P.gold);
    g.line(16, 28, 15, 31, '#c8283c');
    g.line(4, 6, 10, 4, '#f2e6cf').line(5, 7, 10, 5, '#f2e6cf');
  },
  lich(g) { // 書庫の主（ボス）
    g.poly([[5, 31], [10, 14], [22, 14], [27, 31]], P.cloth).ellipse(16, 9, 7, 7, P.cloth);
    g.light(P.cloth, P.clothL).shade(P.cloth, '#1c1238');
    g.line(16, 16, 16, 31, P.gold).line(12, 16, 9, 31, P.goldD).line(20, 16, 23, 31, P.goldD);
    g.ellipse(16, 10, 4.5, 4, P.bone).rect(13, 12, 19, 14, P.bone).shade(P.bone, P.boneD);
    g.rect(13, 9, 14, 10, K).p(13, 9, '#e0b0ff').rect(18, 9, 19, 10, K).p(18, 9, '#e0b0ff');
    g.line(14, 13, 18, 13, P.boneDD);
    g.rect(10, 2, 22, 4, P.gold).p(10, 1, P.gold).p(13, 0, P.gold).p(13, 1, P.gold).p(16, 0, P.gold).p(16, 1, P.gold).p(19, 0, P.gold).p(19, 1, P.gold).p(22, 1, P.gold).p(16, 3, P.ruby);
    g.rect(5, 19, 7, 21, P.bone).ellipse(5, 16, 2.5, 2.5, '#b890ff').p(4, 15, '#f0e0ff');
    g.rect(22, 18, 29, 24, '#7a2a2a').rect(23, 19, 28, 23, '#f2e6cf').line(25, 19, 25, 23, '#7a2a2a').rect(21, 21, 22, 22, P.bone);
    return (o) => o.p(2, 6, P.purpleL).p(29, 5, P.purpleL).p(1, 27, P.purpleL).p(30, 28, P.violet).p(3, 11, P.violet);
  },
  boneking(g) { // 骨の王（ボス）
    g.poly([[3, 31], [7, 16], [25, 16], [29, 31]], '#b8333f').shade('#b8333f', '#7c1f2a');
    g.line(28, 8, 28, 30, P.gold).ellipse(28, 6, 2, 2, P.ruby);
    g.rect(11, 20, 21, 29, P.bone);
    for (const y of [22, 25, 28]) g.line(12, y, 20, y, P.boneDD);
    g.line(16, 20, 16, 29, P.boneD);
    g.ellipse(16, 17, 10, 2.6, '#f2ecdf').p(9, 17, K).p(13, 18, K).p(19, 18, K).p(23, 17, K);
    g.ellipse(16, 10, 8, 7, P.bone).rect(11, 13, 21, 16, P.bone).shade(P.bone, P.boneD);
    g.ellipse(12.5, 10, 2, 2, K).ellipse(19.5, 10, 2, 2, K).p(12, 10, P.yellow).p(19, 10, P.yellow).p(13, 10, P.goldD).p(20, 10, P.goldD);
    g.p(16, 13, K).p(15, 14, K).p(17, 14, K);
    g.line(12, 16, 20, 16, K);
    for (const x of [13, 15, 17, 19]) g.p(x, 15, P.boneDD);
    g.poly([[8, 4], [8, 0], [11, 3], [14, 0], [16, 2], [18, 0], [21, 3], [24, 0], [24, 4]], P.gold).p(12, 3, P.ruby).p(16, 3, P.blue).p(20, 3, P.ruby);
  },
  // ── 第3章 星の塔 ──
  mirror(g) { // 鏡の兵
    g.line(27, 3, 27, 30, P.ironL).poly([[25, 5], [27, 0], [29, 5]], P.crystalL);
    g.rect(11, 14, 22, 29, P.crystal).ellipse(11, 15, 3, 2.5, P.crystal).ellipse(22, 15, 3, 2.5, P.crystal).ellipse(16, 8, 6, 6, P.crystal);
    g.light(P.crystal, P.crystalL).shade(P.crystal, P.crystalD);
    g.line(13, 17, 16, 20, P.crystalD).line(20, 17, 16, 20, P.crystalD).line(16, 20, 16, 28, P.crystalD);
    g.rect(12, 8, 20, 9, K).p(13, 8, '#fff').p(14, 8, P.glow).p(19, 8, '#fff').p(18, 8, P.glow);
    g.rect(12, 30, 14, 31, P.crystalD).rect(18, 30, 20, 31, P.crystalD);
    g.ellipse(7, 20, 6.5, 8.5, '#7a8aa8').ellipse(7, 20, 5, 7, '#e8f8ff');
    g.line(4, 17, 8, 13, '#fff').line(5, 23, 10, 18, '#fff').p(6, 26, '#c0d8ea').p(9, 25, '#c0d8ea');
  },
  storm(g) { // 雷雲
    g.poly([[9, 21], [12, 21], [10, 25], [13, 25], [8, 31], [9, 26], [7, 26]], P.yellow).poly([[21, 21], [24, 21], [22, 24], [25, 24], [20, 30], [21, 25], [19, 25]], P.yellow);
    g.ellipse(16, 14, 12, 7, P.cloud).ellipse(8, 15, 6, 5, P.cloud).ellipse(24, 15, 6, 5, P.cloud).ellipse(12, 9, 6, 5, P.cloud).ellipse(21, 8, 6, 5, P.cloud);
    g.light(P.cloud, P.cloudL).shade(P.cloud, P.cloudD).tint(0, 18, 31, 21, P.cloudD, P.cloud);
    g.line(9, 11, 13, 13, K).line(23, 11, 19, 13, K).rect(10, 14, 12, 15, P.yellow).rect(20, 14, 22, 15, P.yellow).p(12, 15, K).p(20, 15, K);
    g.line(13, 18, 19, 18, K).p(14, 17, K).p(16, 17, K).p(18, 17, K);
    return (o) => o.p(15, 24, '#7ab8ff').p(16, 27, '#7ab8ff').p(4, 24, '#7ab8ff').p(28, 26, '#7ab8ff').p(26, 3, '#fff6a0');
  },
  drake(g) { // 竜の子
    g.poly([[14, 12], [22, 2], [30, 6], [28, 16]], '#a8322a').line(22, 2, 24, 14, P.redD).line(30, 6, 26, 15, P.redD);
    g.path([[24, 25], [28, 28], [30, 24]], 1.3, P.red);
    g.ellipse(18, 21, 7, 7, P.red).ellipse(9, 13, 6, 5, P.red).rect(2, 13, 6, 16, P.red);
    g.rect(13, 27, 15, 30, P.red).rect(20, 27, 22, 30, P.red);
    g.light(P.red, P.redL).shade(P.red, P.redD);
    g.ellipse(17, 23, 4, 5, P.belly).line(14, 22, 20, 22, '#d89040').line(14, 25, 20, 25, '#d89040');
    g.line(8, 8, 10, 4, P.bone).line(12, 9, 15, 5, P.bone);
    g.rect(6, 11, 7, 12, P.yellow).p(7, 11, K).p(7, 12, K);
    g.p(3, 14, P.redD).line(2, 16, 7, 16, P.redD).p(5, 17, '#fff');
    g.p(17, 14, P.orange).p(20, 15, P.orange).p(23, 17, P.orange).p(31, 23, P.boneD);
    g.p(13, 31, P.bone).p(15, 31, P.bone).p(20, 31, P.bone).p(22, 31, P.bone);
    return (o) => o.p(0, 15, P.orange).p(1, 14, P.yellow).p(0, 13, P.orange).p(1, 17, P.orange);
  },
  shade(g) { // 影
    g.poly([[8, 31], [9, 20], [11, 10], [16, 4], [21, 10], [23, 20], [24, 31]], P.shadow);
    g.path([[10, 16], [5, 22], [3, 28]], 1.2, P.shadow).path([[22, 16], [27, 22], [29, 28]], 1.2, P.shadow);
    for (const x of [9, 13, 17, 21]) g.clear(x, 29, x + 1, 31);
    g.light(P.shadow, P.shadowL);
    g.rect(13, 11, 14, 12, '#f0f0ff').rect(18, 11, 19, 12, '#f0f0ff');
    g.p(13, 15, '#c8c0ff').p(14, 16, '#c8c0ff').p(15, 16, '#c8c0ff').p(16, 16, '#c8c0ff').p(17, 16, '#c8c0ff').p(18, 16, '#c8c0ff').p(19, 15, '#c8c0ff');
    g.p(2, 29, P.shadowL).p(4, 30, P.shadowL).p(28, 29, P.shadowL).p(30, 30, P.shadowL);
    return (o) => o.p(5, 8, P.shadowL).p(27, 6, P.shadowL).p(26, 12, '#6a5aa0');
  },
  stareater(g) { // 星喰い（ボス）
    g.path([[6, 22], [3, 26], [1, 30]], 1.2, P.voidM).path([[26, 22], [29, 26], [31, 29]], 1.2, P.voidM).path([[10, 26], [9, 31]], 1, P.voidM).path([[22, 26], [23, 31]], 1, P.voidM);
    g.ellipse(16, 15, 13, 12, P.void).ellipse(14, 12, 9, 7.5, P.voidM).ellipse(12, 9, 4.5, 3.5, P.voidL);
    g.shade(P.void, '#170c2a');
    g.ellipse(16, 10, 4.5, 3.2, '#ffd23a').rect(16, 7, 16, 13, K).p(15, 9, '#fff6c4').tint(18, 11, 20, 13, '#d29a14', '#ffd23a');
    g.ellipse(16, 20, 8, 4, K);
    for (let x = 9; x <= 23; x += 2) g.p(x, 17, P.bone).p(x, 18, P.bone);
    for (let x = 10; x <= 22; x += 2) g.p(x, 23, P.boneD).p(x, 22, P.bone);
    g.ellipse(16, 21, 3, 1.2, '#5a1630');
    for (const [x, y] of [[6, 13], [25, 9], [24, 17], [8, 19], [21, 6]]) g.p(x, y, '#fff1b0');
    g.p(5, 6, '#fff1b0').p(4, 6, '#b9a6ff').p(6, 6, '#b9a6ff').p(5, 5, '#b9a6ff').p(5, 7, '#b9a6ff');
    return (o) => o.p(29, 3, '#fff1b0').p(28, 3, '#9a86e0').p(30, 3, '#9a86e0').p(29, 2, '#9a86e0').p(29, 4, '#9a86e0').p(2, 2, '#fff1b0');
  },
  witch(g) { // 塔の魔女（ボス）
    g.line(28, 6, 28, 31, P.wood);
    g.poly([[8, 31], [11, 19], [21, 19], [24, 31]], P.purple).light(P.purple, P.purpleL).shade(P.purple, P.purpleD);
    g.line(11, 19, 21, 19, P.gold).line(16, 20, 16, 31, P.goldD);
    g.rect(10, 13, 11, 23, '#c8c8e0').rect(21, 13, 22, 23, '#c8c8e0');
    g.ellipse(16, 15, 4.5, 4, P.skin).shade(P.skin, P.skinD);
    g.eye(13, 14, '#5a1a8a').eye(18, 14, '#5a1a8a').p(16, 18, '#c8405a').line(12, 13, 14, 13, '#5a4a6a').line(18, 13, 20, 13, '#5a4a6a');
    g.poly([[9, 10], [23, 10], [20, 3], [17, 0], [21, 0]], P.purpleD).rect(4, 10, 28, 12, P.purpleD).light(P.purpleD, P.purple);
    g.rect(10, 9, 22, 9, P.gold).p(16, 9, P.goldL);
    g.rect(26, 18, 27, 19, P.skin);
    g.p(28, 4, P.goldL).p(27, 4, P.yellow).p(29, 4, P.yellow).p(28, 3, P.yellow).p(28, 5, P.yellow);
    return (o) => o.p(28, 1, '#fff6a0').p(31, 4, '#fff6a0').p(25, 4, '#fff6a0').p(3, 16, P.violet).p(4, 26, P.violet);
  },
  // ── 挑戦 ──
  sigilshade(g) { // 影の印
    g.path([[8, 26], [5, 30]], 1.3, '#1a1230').path([[24, 26], [27, 30]], 1.3, '#1a1230').p(4, 31, '#1a1230').p(28, 31, '#1a1230');
    g.ellipse(16, 15, 13, 13, '#6c5ce0').ellipse(16, 15, 11, 11, '#140f2a');
    g.light('#6c5ce0', '#a898ff');
    for (const [x, y] of [[16, 2], [16, 28], [3, 15], [29, 15], [7, 6], [25, 6], [7, 24], [25, 24]]) g.p(x, y, '#e8e0ff');
    // 塗った形（逆さの T）が影で光る
    g.rect(10, 9, 21, 11, '#3a2a78').rect(14, 11, 17, 21, '#3a2a78');
    g.ellipse(16, 16, 4, 3, '#ff4a6a').rect(16, 14, 16, 18, K).p(15, 15, '#ffc0cc');
    g.line(9, 21, 12, 23, '#4a3a90').line(23, 21, 20, 23, '#4a3a90');
    return (o) => o.p(1, 5, '#a898ff').p(30, 9, '#a898ff').p(2, 27, '#6c5ce0').p(30, 25, '#6c5ce0');
  },
  colossus(g) { // 眠れる巨像
    g.rect(0, 26, 4, 31, P.stone).rect(27, 26, 31, 31, P.stone);
    g.rect(5, 6, 26, 25, P.stone).ellipse(16, 6, 11, 5, P.stone).rect(9, 22, 22, 30, P.stone);
    g.light(P.stone, P.stoneL).shade(P.stone, P.stoneD);
    g.rect(7, 11, 24, 12, P.stoneD);
    g.rect(8, 13, 14, 15, P.stoneDD).rect(17, 13, 23, 15, P.stoneDD).line(9, 14, 13, 14, '#ffb84a').line(18, 14, 22, 14, '#ffb84a').p(11, 14, '#fff0b0').p(20, 14, '#fff0b0');
    g.rect(15, 13, 16, 19, P.stoneL).line(16, 14, 16, 19, P.stoneD).line(14, 20, 17, 20, P.stoneDD);
    g.line(11, 23, 20, 23, P.stoneDD).line(12, 24, 19, 24, P.stoneD);
    g.line(7, 5, 10, 9, P.stoneDD).line(23, 17, 25, 22, P.stoneDD).line(19, 26, 21, 30, P.stoneDD).line(2, 27, 3, 30, P.stoneDD);
    g.p(16, 7, P.glow).p(15, 8, P.glow).p(17, 8, P.glow).p(16, 9, P.glow).p(16, 8, P.glowL);
    g.rect(6, 3, 10, 4, P.moss).p(6, 5, P.moss).p(7, 5, P.mossL).p(8, 2, P.mossL).line(25, 6, 25, 14, P.mossD).p(26, 10, P.moss).p(0, 26, P.mossL).p(1, 26, P.moss);
    g.p(9, 3, P.pinkL).p(25, 12, P.goldL);
  },
};

// 自分：印の魔法使い（帽子と、先の光る筆）
function drawPlayer(g) {
  g.line(26, 10, 25, 30, P.wood);
  g.poly([[9, 31], [11, 20], [21, 20], [23, 31]], '#6c5ce0').light('#6c5ce0', '#9a8cf0').shade('#6c5ce0', '#3e2f9a');
  g.rect(11, 25, 21, 25, P.gold).p(16, 25, P.goldL);
  g.rect(11, 20, 21, 21, P.pink).p(20, 22, P.pink).p(20, 23, P.pink);
  g.ellipse(16, 16, 5, 4, P.skin).shade(P.skin, P.skinD);
  g.rect(11, 13, 21, 14, '#5a3a2a').p(11, 15, '#5a3a2a').p(21, 15, '#5a3a2a');
  g.eye(13, 16).eye(18, 16).p(16, 19, '#c86a5a');
  g.poly([[8, 12], [24, 12], [18, 3], [14, 0], [16, 4]], '#6c5ce0').rect(6, 11, 26, 13, '#4b3eb0');
  g.light('#6c5ce0', '#9a8cf0');
  g.p(17, 7, '#ffd34d').p(16, 7, '#ffe8a0').p(18, 7, '#ffe8a0').p(17, 6, '#ffe8a0').p(17, 8, '#ffe8a0');
  g.rect(24, 22, 25, 23, P.skin);
  g.ellipse(26, 8, 1.6, 1.6, P.violet);
  return (o) => o.p(26, 5, '#ffffff').p(29, 8, P.violet).p(23, 8, P.violet).p(26, 4, P.violet).p(28, 5, '#e8e0ff');
}

export const LOOK_IDS = Object.keys(DRAW);
export function portraitPx(look, cls = 'portrait px') {
  const id = DRAW[look] ? look : 'slime';
  return useSprite('pxm-' + id, sprite('m-' + id, 32, DRAW[id], 'px'), cls);
}
export function playerPx(cls = 'player-svg px') {
  return useSprite('pxm-player', sprite('player', 32, drawPlayer, 'px'), cls);
}
