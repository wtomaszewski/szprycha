import { PNG } from 'pngjs';
import { streetFrames, streetFrameSize } from '../src/render/streetFrames.ts';

export function streetArt() {
  const size = streetFrameSize;
  const sheet = new PNG({
    width: size * Object.keys(streetFrames).length,
    height: size,
  });
  const ink = 0x1a1c2c,
    navy = 0x333c57,
    steel = 0x566c86,
    grey = 0x94b0c2,
    white = 0xf4f4f4,
    red = 0xe43b44,
    orange = 0xef7d57,
    yellow = 0xfeae34,
    gold = 0xffcd75,
    teal = 0x257179,
    blue = 0x3b5dc9,
    brown = 0x5a3a2e,
    chestnut = 0xa65e46,
    sand = 0xe8c39e;
  let frame = streetFrames.works;
  // Quarter-cell precision keeps diagonals legible in the nearest cockpit zoom.
  const unit = size / 48;
  function box(color: number, x: number, y: number, w: number, h: number) {
    for (let j = Math.round(y * unit); j < Math.round((y + h) * unit); j++)
      for (let i = Math.round(x * unit); i < Math.round((x + w) * unit); i++) {
        const p = 4 * (j * sheet.width + frame * size + i);
        sheet.data[p] = color >> 16;
        sheet.data[p + 1] = (color >> 8) & 255;
        sheet.data[p + 2] = color & 255;
        sheet.data[p + 3] = 255;
      }
  }
  function oval(color: number, x: number, y: number, rx: number, ry = rx) {
    for (let i = -ry; i < ry; i += 1 / unit) {
      const half = rx * Math.sqrt(1 - ((i + 0.5 / unit) / ry) ** 2);
      box(color, x - half, y + i, half * 2, 1 / unit);
    }
  }
  function line(
    color: number,
    x: number,
    y: number,
    u: number,
    v: number,
    t = 1,
  ) {
    const n = Math.ceil(Math.hypot(x - u, y - v) * unit);
    for (let i = 0; i <= n; i++)
      box(color, x + ((u - x) * i) / n, y + ((v - y) * i) / n, t, t);
  }
  // Drum mixer, two workers in high-visibility vests and a striped barricade.
  oval(ink, 14, 24, 12, 11);
  oval(yellow, 14, 24, 10, 9);
  oval(ink, 10, 23, 7);
  oval(steel, 10, 23, 5);
  oval(navy, 10, 24, 4);
  box(ink, 13, 31, 3, 11);
  box(ink, 2, 40, 18, 3);
  for (const x of [23, 37]) {
    const y = x === 23 ? 5 : 1;
    box(ink, x - 6, y + 12, 12, 24);
    box(blue, x - 4, y + 19, 8, 14);
    box(orange, x - 5, y + 12, 10, 12);
    box(white, x - 5, y + 19, 10, 2);
    for (const dx of [-3, 2]) box(gold, x + dx, y + 12, 2, 11);
    box(ink, x - 5, y + 3, 10, 10);
    box(sand, x - 4, y + 5, 8, 6);
    box(ink, x - 3, y + 7, 1.5, 2);
    box(ink, x + 1, y + 7, 1.5, 2);
    oval(ink, x, y + 5, 6, 5);
    oval(yellow, x, y + 5, 5, 4);
    box(ink, x - 7, y + 4, 14, 3);
    box(gold, x - 6, y + 4, 12, 2);
  }
  for (const x of [5, 39]) {
    box(ink, x, 28, 4, 19);
    box(ink, x - 3, 44, 10, 3);
    box(grey, x + 1, 36, 2, 8);
  }
  box(ink, 0, 29, 48, 11);
  box(white, 1, 30, 46, 8);
  for (let i = 0; i < 8; i++)
    for (let x = 1; x < 42; x += 10)
      box(red, x + Math.floor(i / 2), 30 + i, 3, 1);
  // Covered carriage with brass trim, driver, shafts, harness and horse.
  frame = streetFrames.carriage;
  box(ink, 2, 15, 20, 20);
  box(0xb13e53, 3, 17, 18, 14);
  box(gold, 2, 29, 19, 2);
  box(ink, 1, 8, 15, 17);
  oval(ink, 9, 10, 9, 6);
  box(navy, 3, 8, 11, 15);
  box(gold, 1, 11, 15, 1);
  box(steel, 5, 13, 6, 8);
  box(ink, 8, 12, 1, 10);
  box(ink, 16, 15, 5, 12);
  box(blue, 16, 16, 4, 9);
  box(sand, 16, 10, 5, 5);
  box(ink, 15, 7, 6, 4);
  box(ink, 14, 10, 9, 1);
  for (const [x, r] of [
    [8, 7],
    [20, 5],
  ] as const) {
    oval(ink, x, 37, r);
    oval(gold, x, 37, r - 2);
    oval(brown, x, 37, r - 3);
    box(gold, x - 1, 36, 2, 2);
  }
  line(ink, 19, 27, 36, 29, 2);
  line(brown, 28, 22, 24, 34, 2);
  for (const x of [29, 32, 37, 40]) {
    box(ink, x, 27, 2, 16);
    box(ink, x, 41, 3, 3);
  }
  oval(ink, 34, 25, 9, 7);
  oval(chestnut, 34, 25, 8, 6);
  line(ink, 34, 23, 37, 10, 6);
  line(chestnut, 36, 23, 38, 12, 4);
  box(ink, 38, 7, 2, 7);
  box(ink, 42, 8, 2, 5);
  box(ink, 38, 11, 7, 8);
  box(chestnut, 39, 12, 5, 6);
  box(ink, 42, 15, 6, 5);
  box(sand, 43, 16, 4, 3);
  box(ink, 41, 13, 1.5, 1.5);
  box(brown, 33, 19, 3, 12);
  box(gold, 34, 23, 2, 2);
  line(ink, 19, 19, 43, 17);
  box(white, 44, 16, 1, 3);
  // Pigeon.
  frame = streetFrames.pigeon;
  for (const x of [21, 29]) {
    box(orange, x, 33, 3, 10);
    box(orange, x, 41, 7, 2);
  }
  line(ink, 1, 37, 22, 29, 5);
  oval(ink, 23, 28, 17, 11);
  oval(grey, 23, 28, 15, 9);
  oval(teal, 34, 21, 6, 10);
  oval(ink, 35, 13, 8);
  oval(steel, 35, 13, 6);
  box(yellow, 41, 14, 6, 3);
  box(white, 36, 10, 3, 3);
  box(ink, 37, 11, 2, 2);
  oval(steel, 20, 28, 12, 6);
  line(navy, 14, 24, 17, 32, 2);
  line(navy, 20, 23, 23, 32, 2);
  // A-14 on a fluorescent temporary board.
  frame = streetFrames.sign;
  box(ink, 21, 31, 6, 15);
  box(grey, 23, 32, 2, 12);
  box(ink, 12, 44, 24, 4);
  box(ink, 0, 0, 48, 41);
  box(0xa7f070, 1, 1, 46, 39);
  for (let i = 0; i < 36 * unit; i++) {
    const y = i / unit,
      half = 1 + y * 0.56;
    box(red, 24 - half, 2 + y, half * 2, 1 / unit);
    if (y > 6 && y < 32) box(yellow, 28 - half, 2 + y, half * 2 - 8, 1 / unit);
  }
  oval(ink, 25, 16, 2.2);
  line(ink, 22, 18, 17, 23, 3);
  line(ink, 17, 24, 13, 31, 2);
  line(ink, 17, 24, 21, 31, 2);
  line(ink, 23, 19, 25, 24, 2);
  line(ink, 17, 19, 30, 30, 1.5);
  oval(ink, 30, 32, 4, 2);
  oval(ink, 28, 31, 2);
  // Peacock fan with concentric eyes.
  frame = streetFrames.peacock;
  oval(ink, 24, 21, 23, 20);
  oval(teal, 24, 21, 22, 19);
  for (let i = 0; i < 11; i++) {
    const a = (i * Math.PI) / 8 - (5 * Math.PI) / 8;
    const x = 24 + 18 * Math.sin(a),
      y = 23 - 16 * Math.cos(a);
    line(0x38b764, 23, 34, x, y, 1.5);
    oval(gold, x, y, 2.6, 3.2);
    oval(blue, x, y, 1.8, 2);
    oval(0x73eff7, x, y, 1);
  }
  box(yellow, 20, 39, 2, 8);
  box(yellow, 26, 39, 2, 8);
  oval(ink, 24, 35, 8, 9);
  oval(blue, 24, 35, 7, 8);
  box(0x0099db, 22, 19, 5, 17);
  oval(ink, 25, 19, 5);
  oval(blue, 25, 19, 4);
  box(white, 26, 17, 2, 2);
  box(yellow, 29, 19, 4, 2);
  // Three spectators with plain scarves and fringed ends.
  frame = streetFrames.fans;
  for (const [x, y, coat, hair, scarf] of [
    [8, 8, navy, chestnut, gold],
    [24, 2, teal, brown, grey],
    [40, 6, steel, gold, 0xff77a8],
  ] as const) {
    box(ink, x - 5, y + 28, 4, 11);
    box(ink, x + 1, y + 28, 4, 11);
    box(ink, x - 8, y + 13, 16, 19);
    box(coat, x - 7, y + 15, 14, 15);
    oval(ink, x, y + 8, 7, 8);
    oval(sand, x, y + 9, 6, 6);
    oval(hair, x, y + 5, 6, 4);
    box(ink, x - 3, y + 9, 1.5, 2);
    box(ink, x + 2, y + 9, 1.5, 2);
    box(scarf, x - 6, y + 15, 12, 4);
    box(scarf, x + 1, y + 18, 5, 9);
    for (const offset of [1, 3, 5]) box(scarf, x + offset, y + 27, 1, 2);
  }
  return sheet;
}
