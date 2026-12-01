// 章：戦い3つ → ボス。戦いは毎回、やさしい候補（tier 1）から1つと、むずかしい候補（tier 2）から1つが出て、自分で選ぶ。
// むずかしい方に勝つと、技を1つ覚えてから効果マスをもらう（REWARD。覚える技が無ければ効果マス2つ）。ボスは2体から種で決まる。
export const CHAPTERS = [
  {
    name: '第1章 苔の回廊',
    pool: [['slime'], ['salamander'], ['shroom'], ['golem', 'bat'], ['slime', 'bat'], ['salamander', 'bat']],
    tier: [1, 1, 1, 2, 2, 2],
    bosses: [['warden'], ['treant']],
  },
  {
    name: '第2章 骨の書庫',
    pool: [['knight'], ['archer'], ['wisp', 'bat'], ['book', 'bat'], ['archer', 'wisp'], ['knight', 'bat']],
    tier: [1, 1, 1, 2, 2, 2],
    bosses: [['lich'], ['boneking']],
  },
  {
    name: '第3章 星の塔',
    pool: [['mirror'], ['drake'], ['storm', 'bat'], ['shade', 'book'], ['mirror', 'bat'], ['drake', 'bat']],
    tier: [1, 1, 1, 2, 2, 2],
    bosses: [['stareater'], ['witch']],
  },
];

export const BATTLES_PER_CHAPTER = 3;
// 戦いの報酬：tier ごとに、もらえる効果マスの数（tiles）・戦いの後の回復（heal）・技を1つ覚えるか（skill）
export const REWARD = { 1: { tiles: 1, heal: 10 }, 2: { tiles: 1, heal: 10, skill: true } };

export const RUN = {
  hp: 40,
  bossHeal: 20, // ボスの後の回復
  bossMaxHp: 5, // ボスの後に増える HP の上限
  slots: 3, // 戦いに持ち込める技
  rerolls: 1, // 引き直し（1回の冒険で）
};

// 挑戦：クリアした床で戦う。相手は選べる（相手ごとに階を数える）。階が上がるほど HP とダメージが増える
export const CHALLENGE = {
  bosses: ['sigilshade', 'colossus'],
  hpStep: 0.15, // 1階ごとの HP の増え方
  dmgStep: 0.15, // 1階ごとのダメージの増え方
};
