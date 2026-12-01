// 章：戦い3つ → ボス。試作は章1と、章2の頭（戦い2つ）まで。
export const CHAPTERS = [
  {
    name: '第1章 苔の回廊',
    battles: [['slime'], ['salamander'], ['golem', 'bat']],
    boss: ['warden'],
  },
  {
    name: '第2章 骨の書庫',
    battles: [['wisp', 'bat'], ['knight']],
    boss: null, // 試作はここまで
  },
];

export const RUN = {
  hp: 40,
  restHeal: 8, // ふつうの戦いの後の回復
  bossHeal: 20, // ボスの後の回復
  slots: 3, // 戦いに持ち込める技
  rerolls: 1, // 引き直し（1回の冒険で）
};
