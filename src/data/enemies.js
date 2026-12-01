// 敵。cycle の行動を順にくり返す。wait は「その行動まであと何手」。
// 行動の効果 fx：
//   hit  { dmg }            打つ（よけられない、盾で受ける）
//   area { at, dmg }        範囲（そのマスの色が消える。いたらダメージと色が全部消える）
//   fire { at, life }       炎を置く（life 手残る。入ると 3）
//   rock { at, life }       岩を置く（life 手残る。入れない）
//   guard { block }         敵が盾を得る
//   heal { amt }            敵が回復する
// at（狙い）：row:y / col:x / prow（自分の段）/ pcol（自分の列）/ plus（自分の段と列）/ around（自分のまわり3×3）
//   / here（自分のマス）/ ring（外周）/ center（内側3×3）/ corners / checker:0|1 / cells:i,j / half（自分のいる側の半分）
// 狙いは、その行動が「次の行動」になった時の自分の位置で決まり、そのあと動かない。
export const ENEMIES = {
  slime: {
    name: 'スライム', hp: 50, look: 'slime',
    cycle: [
      { wait: 3, fx: [{ k: 'hit', dmg: 4 }] },
      { wait: 3, fx: [{ k: 'area', at: 'prow', dmg: 6 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 3 }] },
      { wait: 3, fx: [{ k: 'area', at: 'pcol', dmg: 6 }] },
    ],
  },
  salamander: {
    name: '火トカゲ', hp: 60, look: 'lizard',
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
    name: 'コウモリ', hp: 18, look: 'bat',
    cycle: [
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
  wisp: {
    name: '鬼火', hp: 50, look: 'wisp',
    cycle: [
      { wait: 2, fx: [{ k: 'fire', at: 'here', life: 6 }] },
      { wait: 3, fx: [{ k: 'area', at: 'pcol', dmg: 7 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 4 }] },
    ],
  },
  knight: {
    name: '骨の騎士', hp: 100, look: 'knight',
    cycle: [
      { wait: 3, fx: [{ k: 'guard', block: 8 }] },
      { wait: 2, fx: [{ k: 'area', at: 'half', dmg: 9 }] },
      { wait: 2, fx: [{ k: 'hit', dmg: 6 }] },
      { wait: 2, fx: [{ k: 'area', at: 'prow', dmg: 7 }] },
    ],
  },
};
