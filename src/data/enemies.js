// 敵。cycle の行動を順にくり返す。wait は「その行動まであと何手」。
// 行動の効果 fx：
//   hit  { dmg }            打つ（よけられない、盾で受ける）
//   area { at, dmg }        範囲（そのマスの色が消える。いたらダメージと色が全部消える）
//   fire { at, life }       炎を置く（life 手残る。入ると 3）
//   rock { at, life }       岩を置く（life 手残る。入れない）
//   guard { block }         敵が盾を得る
//   heal { amt }            敵が回復する
// at（狙い）：row:y / col:x / prow（自分の行）/ pcol（自分の列）/ plus（自分の行と列）/ around（自分のまわり3×3）
//   / here（自分のマス）/ ring（外周）/ center（内側3×3）/ corners / checker:0|1 / cells:i,j / half（自分のいる側の半分）
// 狙いは、その行動が「次の行動」になった時の自分の位置で決まり、そのあと動かない。
// 名前は和名でそろえる（docs/plan.md の言葉の表）。
export const ENEMIES = {
  // ── 第1章 苔の回廊 ──
  slime: {
    name: '苔玉', hp: 50, look: 'slime',
    cycle: [
      { wait: 3, fx: [{ k: 'hit', dmg: 4 }] },
      { wait: 3, fx: [{ k: 'area', at: 'prow', dmg: 6 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 3 }] },
      { wait: 3, fx: [{ k: 'area', at: 'pcol', dmg: 6 }] },
    ],
  },
  salamander: {
    name: '火蜥蜴', hp: 60, look: 'lizard',
    cycle: [
      { wait: 3, fx: [{ k: 'fire', at: 'pcol', life: 5 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 5 }] },
      { wait: 2, fx: [{ k: 'area', at: 'around', dmg: 7 }] },
    ],
  },
  golem: {
    name: '岩人形', hp: 70, look: 'golem',
    cycle: [
      { wait: 3, fx: [{ k: 'rock', at: 'corners', life: 8 }] },
      { wait: 2, fx: [{ k: 'area', at: 'center', dmg: 8 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 4 }] },
    ],
  },
  bat: {
    name: '羽虫', hp: 18, look: 'bat',
    cycle: [
      { wait: 2, fx: [{ k: 'hit', dmg: 3 }] },
    ],
  },
  shroom: {
    name: '毒茸', hp: 55, look: 'shroom',
    cycle: [
      { wait: 3, fx: [{ k: 'area', at: 'center', dmg: 5 }] },
      { wait: 2, fx: [{ k: 'heal', amt: 8 }] },
      { wait: 3, fx: [{ k: 'area', at: 'ring', dmg: 5 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 3 }] },
    ],
  },
  warden: {
    name: '印の番人', hp: 130, look: 'warden', boss: true,
    cycle: [
      { wait: 2, fx: [{ k: 'area', at: 'plus', dmg: 8 }] },
      { wait: 2, fx: [{ k: 'fire', at: 'ring', life: 4 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 5 }] },
      { wait: 3, fx: [{ k: 'area', at: 'half', dmg: 9 }] },
      { wait: 2, fx: [{ k: 'guard', block: 10 }, { k: 'rock', at: 'cells:6,18', life: 6 }] },
    ],
  },
  treant: {
    name: '苔の大樹', hp: 140, look: 'treant', boss: true,
    cycle: [
      { wait: 3, fx: [{ k: 'area', at: 'ring', dmg: 7 }] },
      { wait: 2, fx: [{ k: 'rock', at: 'corners', life: 6 }, { k: 'hit', dmg: 3 }] },
      { wait: 3, fx: [{ k: 'area', at: 'center', dmg: 9 }] },
      { wait: 2, fx: [{ k: 'heal', amt: 10 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 6 }] },
    ],
  },

  // ── 第2章 骨の書庫 ──
  wisp: {
    name: '鬼火', hp: 50, look: 'wisp',
    cycle: [
      { wait: 2, fx: [{ k: 'fire', at: 'here', life: 6 }] },
      { wait: 3, fx: [{ k: 'area', at: 'pcol', dmg: 7 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 4 }] },
    ],
  },
  knight: {
    name: '骨の騎士', hp: 90, look: 'knight',
    cycle: [
      { wait: 3, fx: [{ k: 'guard', block: 8 }] },
      { wait: 2, fx: [{ k: 'area', at: 'half', dmg: 8 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 6 }] },
      { wait: 2, fx: [{ k: 'area', at: 'prow', dmg: 7 }] },
    ],
  },
  archer: {
    name: '骨の弓兵', hp: 60, look: 'archer',
    cycle: [
      { wait: 2, fx: [{ k: 'area', at: 'prow', dmg: 6 }] },
      { wait: 2, fx: [{ k: 'area', at: 'pcol', dmg: 6 }] },
      { wait: 3, fx: [{ k: 'hit', dmg: 5 }] },
    ],
  },
  book: {
    name: '飛ぶ書', hp: 45, look: 'book',
    cycle: [
      { wait: 3, fx: [{ k: 'area', at: 'half', dmg: 6 }] },
      { wait: 3, fx: [{ k: 'fire', at: 'center', life: 3 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 4 }] },
    ],
  },
  lich: {
    name: '書庫の主', hp: 150, look: 'lich', boss: true,
    cycle: [
      { wait: 2, fx: [{ k: 'area', at: 'half', dmg: 7 }] },
      { wait: 3, fx: [{ k: 'area', at: 'ring', dmg: 7 }] },
      { wait: 2, fx: [{ k: 'guard', block: 10 }, { k: 'fire', at: 'center', life: 3 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 7 }] },
    ],
  },
  boneking: {
    name: '骨の王', hp: 160, look: 'boneking', boss: true,
    cycle: [
      { wait: 2, fx: [{ k: 'guard', block: 8 }] },
      { wait: 2, fx: [{ k: 'area', at: 'half', dmg: 10 }] },
      { wait: 3, fx: [{ k: 'hit', dmg: 7 }] },
      { wait: 3, fx: [{ k: 'area', at: 'plus', dmg: 9 }, { k: 'rock', at: 'corners', life: 5 }] },
    ],
  },

  // ── 第3章 星の塔 ──
  mirror: {
    name: '鏡の兵', hp: 80, look: 'mirror',
    cycle: [
      { wait: 3, fx: [{ k: 'area', at: 'plus', dmg: 9 }] },
      { wait: 2, fx: [{ k: 'area', at: 'around', dmg: 8 }] },
      { wait: 2, fx: [{ k: 'guard', block: 8 }, { k: 'hit', dmg: 5 }] },
    ],
  },
  storm: {
    name: '雷雲', hp: 70, look: 'storm',
    cycle: [
      { wait: 2, fx: [{ k: 'area', at: 'row:2', dmg: 9 }] },
      { wait: 2, fx: [{ k: 'area', at: 'col:2', dmg: 9 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 5 }] },
    ],
  },
  drake: {
    name: '竜の子', hp: 85, look: 'drake',
    cycle: [
      { wait: 2, fx: [{ k: 'fire', at: 'prow', life: 4 }] },
      { wait: 2, fx: [{ k: 'area', at: 'pcol', dmg: 9 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 7 }] },
    ],
  },
  shade: {
    name: '影', hp: 60, look: 'shade',
    cycle: [
      { wait: 1, fx: [{ k: 'area', at: 'here', dmg: 10 }] },
      { wait: 2, fx: [{ k: 'area', at: 'here', dmg: 10 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 4 }] },
    ],
  },
  stareater: {
    name: '星喰い', hp: 215, look: 'stareater', boss: true,
    cycle: [
      { wait: 2, fx: [{ k: 'area', at: 'half', dmg: 12 }] },
      { wait: 2, fx: [{ k: 'fire', at: 'ring', life: 4 }] },
      { wait: 2, fx: [{ k: 'area', at: 'plus', dmg: 11 }] },
      { wait: 2, fx: [{ k: 'guard', block: 15 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 9 }] },
      { wait: 3, fx: [{ k: 'rock', at: 'corners', life: 6 }, { k: 'area', at: 'center', dmg: 10 }] },
    ],
  },
  witch: {
    name: '塔の魔女', hp: 240, look: 'witch', boss: true,
    cycle: [
      { wait: 2, fx: [{ k: 'area', at: 'plus', dmg: 9 }] },
      { wait: 2, fx: [{ k: 'area', at: 'around', dmg: 9 }] },
      { wait: 3, fx: [{ k: 'heal', amt: 12 }] },
      { wait: 2, fx: [{ k: 'fire', at: 'prow', life: 5 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 8 }] },
    ],
  },

  // ── 挑戦（クリアした床で戦う、最後のボスより強い相手）──
  sigilshade: {
    name: '影の印', hp: 230, look: 'sigilshade', boss: true,
    cycle: [
      { wait: 2, fx: [{ k: 'area', at: 'half', dmg: 13 }] },
      { wait: 2, fx: [{ k: 'area', at: 'plus', dmg: 12 }] },
      { wait: 2, fx: [{ k: 'fire', at: 'around', life: 4 }] },
      { wait: 4, fx: [{ k: 'area', at: 'around', dmg: 22 }] }, // 溜め：よければ大技を作る間がある
      { wait: 2, fx: [{ k: 'guard', block: 14 }, { k: 'rock', at: 'corners', life: 6 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 11 }] },
    ],
  },
  // 動きは遅いが、打つ（よけられない）が重い。盾で受けて、溜めた大技で倒す相手
  colossus: {
    name: '眠れる巨像', hp: 260, look: 'colossus', boss: true,
    cycle: [
      { wait: 4, fx: [{ k: 'hit', dmg: 11 }] },
      { wait: 4, fx: [{ k: 'hit', dmg: 13 }] },
      { wait: 5, fx: [{ k: 'area', at: 'around', dmg: 18 }] },
      { wait: 4, fx: [{ k: 'hit', dmg: 15 }] },
      { wait: 5, fx: [{ k: 'guard', block: 16 }] },
    ],
  },
};
