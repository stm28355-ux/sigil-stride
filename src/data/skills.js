// 技（印）。art は上の段から、# が形。数字は試作の目安（ボットで直す）。
// moves は形を一から作る最少の歩数（今いるマスが塗ってある所から）。テストで確かめる。
export const SKILLS = {
  thrust: { name: '突き', art: ['###'], dmg: 6, moves: 2 },
  hook: { name: '鉤', art: ['#..', '###'], dmg: 11, moves: 3 },
  wall: { name: '壁', art: ['##', '##'], dmg: 3, block: 8, moves: 3 },
  bolt: { name: '稲妻', art: ['.##', '##.'], dmg: 9, delay: 1, moves: 3 },
  fang: { name: '牙', art: ['###', '.#.'], dmg: 15, moves: 4 },
  spear: { name: '槍', art: ['#####'], dmg: 21, moves: 4 },
  swirl: { name: '渦', art: ['##', '##', '#.'], dmg: 13, block: 6, moves: 4 },
  ring: { name: '癒しの輪', art: ['#.#', '###'], heal: 9, moves: 4 },
  hammer: { name: '鎚', art: ['###', '.#.', '.#.'], dmg: 28, moves: 5 },
  cross: { name: '十字', art: ['.#.', '###', '.#.'], dmg: 15, all: true, moves: 6 },
};

// 冒険の始めに持っている技
export const START_SKILLS = ['thrust', 'hook', 'wall', 'bolt'];
// ボスの後に解禁できる候補（試作）
export const UNLOCK_SKILLS = ['fang', 'spear', 'swirl', 'ring', 'hammer', 'cross'];
