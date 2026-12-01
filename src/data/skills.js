// 技（印）。art は上の行から、# が形。名前は和名（漢字）でそろえる。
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
  drain: { name: '吸い', art: ['##', '#.'], dmg: 5, heal: 3, moves: 2 },
  scythe: { name: '鎌', art: ['##.', '.#.', '.##'], dmg: 19, pierce: true, moves: 4 },
  bulwark: { name: '砦', art: ['###', '###'], dmg: 6, block: 14, moves: 5 },
};

// 冒険の始めに持っている技
export const START_SKILLS = ['thrust', 'hook', 'wall', 'bolt'];
// 初めから解禁の候補に出る技。ほかは冒険を終えるたびに増える（META_ORDER）
export const UNLOCK_SKILLS = ['fang', 'spear', 'swirl', 'ring', 'hammer', 'cross'];
