// 章：戦い3つ → ボス。戦いは章の候補（pool）から毎回2つ出て、自分で選ぶ。ボスは2体から種で決まる。
export const CHAPTERS = [
  {
    name: '第1章 苔の回廊',
    pool: [['slime'], ['salamander'], ['golem', 'bat'], ['shroom'], ['slime', 'bat']],
    bosses: [['warden'], ['treant']],
  },
  {
    name: '第2章 骨の書庫',
    pool: [['wisp', 'bat'], ['knight'], ['archer'], ['book', 'bat'], ['archer', 'wisp']],
    bosses: [['lich'], ['boneking']],
  },
  {
    name: '第3章 星の塔',
    pool: [['mirror'], ['storm', 'bat'], ['drake'], ['shade', 'book'], ['mirror', 'wisp']],
    bosses: [['stareater'], ['witch']],
  },
];

export const BATTLES_PER_CHAPTER = 3;

export const RUN = {
  hp: 40,
  restHeal: 10, // ふつうの戦いの後の回復
  bossHeal: 20, // ボスの後の回復
  bossMaxHp: 5, // ボスの後に増える HP の上限
  slots: 3, // 戦いに持ち込める技
  rerolls: 1, // 引き直し（1回の冒険で）
};

// 挑戦：クリアした床で戦う。階が上がるほど HP とダメージが増える
export const CHALLENGE = {
  boss: ['sigilshade'],
  hpStep: 0.15, // 1階ごとの HP の増え方
  dmgStep: 0.15, // 1階ごとのダメージの増え方
};
