// レリック：冒険の間ずっと効き、決まりを変える。fx は戦いの決まり（rules）に重ねる。
export const RELICS = {
  ember: { name: '残り火の筆', short: '余りが消えない（使ったマスだけ消える）', fx: { keepLeftover: true } },
  tome: { name: '四の書', short: '戦いに持ち込める技が 4つ', fx: { slots: 4 } },
  eye: { name: '見張りの目', short: '敵の行動が 1手遅く来る', fx: { foresight: 1 } },
  broom: { name: '清めの箒', short: '払う（1手）が使える。2マスごとに HP+1', fx: { sweep: true, sweepHeal: 0.5 } },
  cloak: { name: '厚い外套', short: '戦いの始めに 盾 6', fx: { startBlock: 6 } },
  blood: { name: '血のインク', short: '余り 1マスごとに +10%（+5% のかわり）', fx: { leftoverRate: 0.1 } },
};
