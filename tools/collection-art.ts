import { PNG } from 'pngjs';
import {
  collectionFrames,
  collectionSize,
} from '../src/render/collectionFrames.ts';

// A bell-shaped cap, five cap colours and four satchel badges.
const gnome = [
  '.......##.......',
  '......#yy#......',
  '.....##hh##.....',
  '....#hwhhhh#....',
  '...#hwhhhhhh#...',
  '..#yyyyyyyyyy#..',
  '..############..',
  '...#ws#ss#sw#...',
  '...#wwsoosww#...',
  '..#ccwwwwwwcc#..',
  '.#scccwwwwcccs#.',
  '.#s#cccwwccc#s#.',
  '..##cccyyccc##..',
  '...##########...',
  '..#bbb#..#bbb#..',
  '..#####..#####..',
];
const mermaid = [
  '......#.#.#.....',
  '..#...yyyyy.....',
  '.#w#.#rrro##....',
  '.#w#.#roosrr#...',
  '.#w#.#rssssr#...',
  '.#w#.#s#ss#s#...',
  '.#w#.#rssssr###.',
  '#yyy#rrwccw#yyy#',
  '.#s#ss#ccc#ywcwy',
  '..#.##cttc#ycccy',
  '.....#mmtc#ywcwy',
  '.##..#tmmtc#yyy#',
  '#mt#.#ctmmt####.',
  '.#mt##cctmt#....',
  '..#mmmtmmt#.....',
  '...#######......',
];
const found = [
  '................',
  '.....######.....',
  '...##tttttt##...',
  '..#tttttttttt#..',
  '..#ttttttttww#..',
  '.#ttttttttwwtt#.',
  '.#tttttttwwttt#.',
  '.#ttwwttwwtttt#.',
  '.#tttwwwwttttt#.',
  '.#ttttwwtttttt#.',
  '.#tttttttttttt#.',
  '..#tttttttttt#..',
  '..#tttttttttt#..',
  '...##tttttt##...',
  '.....######.....',
  '................',
];
const badges = [
  ['.###.', '#ywy#', '#www#', '#ywy#', '.###.'],
  ['#####', 'wbbbw', 'wwbww', 'wwwww', '#####'],
  ['.###.', '#yyy#', '#ywy#', '#yyy#', '.###.'],
  ['..p..', '.pyp.', '..p..', '.gtg.', '..t..'],
];
export function collectionArt(size: number) {
  const scale = size / collectionSize;
  const sheet = new PNG({
    width: size * (collectionFrames.found + 1),
    height: size,
  });
  for (let frame = 0; frame <= collectionFrames.found; frame++) {
    const badge = Math.floor(frame / 5);
    const colors: Record<string, number> = {
      '#': 0x1a1c2c,
      y: 0xffcd75,
      w: 0xf4f4f4,
      b: 0x5a3a2e,
      s: 0xe8c39e,
      o: 0xef7d57,
      r: 0xb13e53,
      t: 0x257179,
      m: 0x73eff7,
      p: 0xff77a8,
      g: 0xa7f070,
      h: [0xe43b44, 0x3b5dc9, 0x3e8948, 0x5d275d, 0xef7d57][frame % 5]!,
      c: [0x257179, 0xb86f50, 0x41a6f6, 0x3b5dc9][badge] ?? 0x3b5dc9,
    };
    const rows =
      frame === collectionFrames.found
        ? found
        : frame === collectionFrames.mermaid
          ? mermaid
          : gnome;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const i = Math.floor(x / scale),
          j = Math.floor(y / scale);
        const symbol =
          (rows === gnome && badges[badge]?.[j - 9]?.[i - 11]) || rows[j]![i]!;
        if (symbol === '.') continue;
        const at = 4 * (y * sheet.width + frame * size + x);
        // At cockpit resolution add eye glints, a highlight on the cap
        // and scales along the mermaid's tail.
        const u = x % scale,
          v = y % scale;
        const glint =
          symbol === '#' &&
          u === 1 &&
          v === 1 &&
          ((rows === gnome && j === 7 && (i === 6 || i === 9)) ||
            (rows === mermaid && j === 5 && (i === 7 || i === 10)));
        const highlight =
          (symbol === 'h' && v === 0 && rows[j - 1]?.[i] !== 'h') ||
          (symbol === 'm' && (u === 1 || u === 2) && v === 1);
        const color =
          scale >= 4 && (glint || highlight) ? colors.w! : colors[symbol]!;
        sheet.data.writeUInt32BE(color * 256 + 255, at);
      }
  }
  return sheet;
}
