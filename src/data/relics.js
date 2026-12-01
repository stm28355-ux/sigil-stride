// 秘宝：冒険の間ずっと効き、決まりを変える。fx は戦いの決まり（rules）に重ねる。
// slots・maxHp は冒険の側で使う（戦いの決まりには入れない）。
export const RELICS = {
  ember: { name: '残り火の筆', short: '余りが消えない（使ったマスだけ消える）', fx: { keepLeftover: true } },
  tome: { name: '四の書', short: '戦いに持ち込める技が 4つ', fx: { slots: 4 } },
  eye: { name: '見張りの目', short: '敵の行動が 1手遅く来る。かわりに敵の HP +40%', fx: { foresight: 1, enemyHp: 1.4 } },
  broom: { name: '清めの箒', short: '払う（1手）が使える。2マスごとに HP+1', fx: { sweep: true, sweepHeal: 0.5 } },
  cloak: { name: '厚い外套', short: '戦いの始めに 盾 6', fx: { startBlock: 6 } },
  blood: { name: '血の墨', short: '余り 1マスごとに +10%（+5% のかわり）', fx: { leftoverRate: 0.1 } },
  ink: { name: '消えない墨', short: '範囲をよけたとき、色が消えない。かわりに敵の HP +30%', fx: { eraseOnArea: false, enemyHp: 1.3 } },
  vessel: { name: '命の器', short: 'HP の上限 +12（すぐ回復も +12）', fx: { maxHp: 12 } },
};

// 初めから選べる秘宝と、冒険を終えるたびに増える物（決まった順）
export const START_RELICS = ['ember', 'tome', 'eye', 'broom', 'cloak', 'ink'];
