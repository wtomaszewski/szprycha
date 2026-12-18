import type { Inspection, Part } from '../gameplay/garage/Inspection';
import type { Portrait } from '../content/avatars';
import { drawPortrait, portraitSize, type PortraitDesign } from './portraitArt';
import { drawDecal } from './decals';
import { trailColors } from './TireTrail';
import type { Item, Outfit } from '../content/workshop';
import { PixelTile } from './PixelTile';
import { drawRider, framePaint, helmets, riderPaint } from './riderGenerator';
import {
  idleRiderPose,
  type RiderLook,
  type HelmetColor,
} from './spriteFrames';
import {
  ink,
  shadow,
  steel,
  gray,
  white,
  gold,
  orange,
  cyan,
  navy,
  tan,
  red,
  blue,
  skin,
  mint,
  purple,
  teal,
  burgundy,
} from './spritePalette';

const designs: Record<Portrait, PortraitDesign> = {
  comet: {
    style: 'helmet',
    hat: orange,
    hatLight: gold,
    age: 'young',
    backdrop: navy,
    shirt: cyan,
    hair: ink,
    skin: tan,
    hairstyle: 'curly',
  },
  echo: {
    style: 'helmet',
    hat: teal,
    hatLight: mint,
    age: 'young',
    backdrop: purple,
    shirt: blue,
    hair: burgundy,
    skin,
    glasses: true,
  },
};

export function portraitCanvas(id: Portrait) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = portraitSize;
  canvas.setAttribute('aria-hidden', 'true');
  const tile = new PixelTile(new ImageData(portraitSize, portraitSize));
  drawPortrait(tile, 'happy', designs[id]);
  canvas.getContext('2d')!.putImageData(tile.image, 0, 0);
  return canvas;
}

function helmet(
  tile: PixelTile,
  x: number,
  y: number,
  color: HelmetColor,
  pattern: Outfit['kask'],
) {
  tile.oval(x, y, 20, 16, ink);
  tile.oval(x + 1, y + 1, 18, 14, helmets[color]);
  tile.rect(x + 1, y + 10, 20, 3, ink);
  tile.rect(x + 4, y + 12, 12, 4, ink);
  if (pattern === 'stripe') {
    tile.rect(x + 8, y + 1, 5, 9, ink);
    tile.rect(x + 9, y + 1, 2, 9, white);
  } else if (pattern === 'dots') {
    for (const dy of [4, 8])
      for (const dx of [4, 9, 14]) tile.rect(x + dx, y + dy, 2, 2, navy);
  }
  tile.line(x + 3, y + 5, x + 6, y + 3, white);
  tile.rect(x + 14, y + 11, 6, 1, steel);
}

function bell(tile: PixelTile, id: Outfit['dzwonek']) {
  tile.oval(3, 5, 17, 16, ink);
  tile.oval(
    4,
    6,
    15,
    14,
    id === 'bellGold' ? gold : id === 'bellGlass' ? cyan : tan,
  );
  tile.rect(2, 15, 19, 6, ink);
  tile.rect(3, 16, 17, 1, steel);
  if (id === 'bellGold') {
    tile.rect(3, 16, 17, 1, gold);
    tile.rect(4, 17, 15, 2, orange);
    tile.line(14, 9, 16, 13, orange, 2);
    tile.rect(10, 4, 3, 2, gold);
  }
  tile.line(6, 11, 9, 8, white, 2);
  tile.rect(19, 5, 4, 3, gold);
  tile.line(20, 7, 18, 12, ink);
}

export function itemIcon(item: Item, color: HelmetColor) {
  if (item.kategoria === 'avatar') return portraitCanvas(item.id);
  const icon = document.createElement('canvas');
  icon.width = icon.height = 24;
  icon.setAttribute('aria-hidden', 'true');
  const tile = new PixelTile(new ImageData(24, 24));
  if (item.kategoria === 'naklejka') drawDecal(tile, item.id, 4, 4, 3);
  if (item.kategoria === 'slad') {
    for (let i = 0; i < 4; i++)
      tile.rect(2 + 5 * i, 17 - i * 5, 5, 5, trailColors[item.id], 70 + 60 * i);
  }
  if (item.kategoria === 'kask') helmet(tile, 2, 4, color, item.id);
  if (item.kategoria === 'dzwonek') bell(tile, item.id);
  if (item.kategoria === 'rama') {
    tile.bevel(3, 6, 18, 16, ink);
    tile.bevel(4, 7, 16, 14, framePaint[item.id]);
    tile.rect(6, 2, 12, 5, ink);
    tile.rect(7, 3, 10, 2, steel);
    tile.rect(6, 9, 2, 8, white);
    tile.rect(12, 7, 5, 6, ink);
    tile.rect(13, 7, 3, 5, framePaint[item.id]);
  }
  icon.getContext('2d')!.putImageData(tile.image, 0, 0);
  return icon;
}

// Side elevation for the fitting stand, using the same palette as the ride.
export function previewBike(
  canvas: HTMLCanvasElement,
  color: HelmetColor,
  outfit: Outfit,
  inspection?: Inspection,
) {
  const faulty = (part: Part) => inspection?.status(part) === 'fault';
  canvas.width = 104;
  canvas.height = 64;
  const tile = new PixelTile(new ImageData(canvas.width, canvas.height));
  const paint = outfit.rama ? framePaint[outfit.rama] : steel;
  tile.oval(5, 57, 94, 6, ink);
  for (const hub of [25, 79]) {
    for (const [size, fill] of [
      [36, ink],
      [32, steel],
      [30, ink],
      [28, shadow],
    ] as const)
      tile.oval(hub - size / 2, 42 - size / 2, size, size, fill);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      tile.line(
        hub,
        42,
        hub + Math.round(Math.cos(a) * 14),
        42 + Math.round(Math.sin(a) * 14),
        gray,
      );
    }
    tile.oval(hub - 3, 39, 6, 6, ink);
  }
  tile.line(25, 41, 49, 42, steel);
  if (faulty('chain')) {
    tile.line(25, 44, 35, 55, steel);
    tile.line(35, 55, 49, 47, steel);
  } else tile.line(25, 44, 49, 47, steel);
  for (const [radius, fill] of [
    [2.3, ink],
    [1.3, paint],
  ] as const)
    for (const [x, y, u, v] of [
      [25, 42, 49, 44],
      [25, 42, 41, 23],
      [49, 44, 38, 16],
      [42, 23, 68, 20],
      [49, 44, 70, 26],
      [66, 12, 79, 42],
    ] as const)
      tile.stroke(x, y, u, v, radius, fill);
  tile.line(43, 22, 67, 19, white);
  const seat = faulty('saddle') ? 7 : 14;
  if (seat < 14) tile.line(38, seat, 38, 16, steel, 2);
  tile.bevel(31, seat, 15, 5, ink);
  tile.rect(33, seat, 9, 1, steel);
  tile.oval(44, 39, 11, 11, ink);
  tile.oval(46, 41, 7, 7, steel);
  tile.line(48, 43, 54, 49, ink, 2);
  tile.rect(52, 50, 8, 2, gold);
  tile.line(65, 13, 72, 8, ink, 3);
  tile.rect(68, 8, 12, 3, ink);
  tile.rect(73, 8, 6, 1, steel);
  if (!faulty('bell')) tile.oval(66, 5, 5, 5, gold);
  tile.rect(70, 16, 4, 3, white);
  if (outfit.naklejka) drawDecal(tile, outfit.naklejka, 54, 25, 2);
  if (!inspection) {
    tile.rect(30, 20, 5, 3, orange);
    if (outfit.slad)
      for (let i = 0; i < 6; i++)
        tile.rect(1 + i * 4, 57, 3, 3, trailColors[outfit.slad], 45 + i * 42);
    helmet(tile, 26, 0, color, outfit.kask);
  } else {
    if (!faulty('reflector')) {
      tile.bevel(28, 19, 8, 5, ink);
      tile.rect(29, 20, 6, 3, red);
      tile.rect(30, 20, 3, 1, white);
    }
    tile.line(75, 11, 82, faulty('brake') ? 12 : 18, steel, 2);
    if (!faulty('brake')) tile.line(75, 13, 72, 28, ink);
    if (faulty('tires')) {
      tile.rect(62, 55, 34, 6, 0, 0);
      tile.bevel(65, 54, 28, 4, ink);
    }
  }
  canvas.getContext('2d')!.putImageData(tile.image, 0, 0);
}

// Badge centres on the 148 × 94 inspection board.
export const pins: Record<Part, [number, number]> = {
  helmet: [17, 16],
  brake: [132, 45],
  bell: [109, 15],
  reflector: [49, 46],
  tires: [121, 78],
  chain: [80, 78],
  saddle: [75, 15],
};

export function previewRider(
  canvas: HTMLCanvasElement,
  color: HelmetColor,
  outfit: Outfit,
  look: RiderLook,
) {
  canvas.width = canvas.height = 32;
  const tile = new PixelTile(new ImageData(32, 32));
  drawRider(tile, idleRiderPose, look, helmets[color], outfit);
  canvas.getContext('2d')!.putImageData(tile.image, 0, 0);
}

export function garageArt(
  canvas: HTMLCanvasElement,
  color: HelmetColor,
  outfit: Outfit,
  inspection: Inspection,
  look: RiderLook,
) {
  const [, shirt, bright, , complexion, build] = riderPaint[look];
  canvas.width = 148;
  canvas.height = 94;
  const tile = new PixelTile(new ImageData(canvas.width, canvas.height));
  tile.rect(0, 0, 148, 94, shadow);
  for (let y = 3; y < 68; y += 5)
    for (let x = 2; x < 148; x += 5) tile.rect(x, y, 1, 1, gray);
  tile.rect(0, 66, 148, 28, gray);
  tile.rect(0, 66, 148, 3, ink);
  for (let x = 0; x < 148; x += 20) tile.line(x, 70, x - 9, 93, shadow);
  tile.rect(0, 82, 148, 1, shadow);
  tile.oval(9, 74, 29, 6, shadow);
  // Rider in the workshop, standing next to the bike.
  for (const x of [17, 26]) {
    tile.rect(x, 57, 7, 18, ink);
    tile.rect(x + 1, 60, 4, 11, navy);
    tile.bevel(x - 1, 72, 10, 5, ink);
    tile.rect(x, 74, 8, 2, white);
  }
  tile.bevel(12 - build, 43, 26 + 2 * build, 14, ink);
  tile.bevel(13 - build, 44, 24 + 2 * build, 10, shirt);
  tile.rect(13 - build, 54, 4, 6, complexion);
  tile.rect(33 + build, 54, 4, 6, complexion);
  tile.rect(17 - build, 44, 16 + 2 * build, 16, ink);
  tile.rect(18 - build, 44, 14 + 2 * build, 14, shirt);
  tile.rect(18 - build, 51, 14 + 2 * build, 3, bright);
  tile.bevel(16, 28, 18, 17, ink);
  tile.bevel(18, 32, 15, 12, complexion);
  tile.rect(17, 30, 7, 4, tan);
  tile.rect(24, 30, 8, 2, tan);
  tile.rect(19, 29, 5, 1, gold);
  tile.rect(18, 34, 2, 3, tan);
  tile.rect(22, 35, 2, 3, ink);
  tile.rect(29, 35, 2, 3, ink);
  tile.rect(25, 40, 4, 1, ink);
  helmet(tile, 14, 20, color, outfit.kask);
  if (inspection.status('helmet') === 'fault') {
    tile.line(18, 34, 14, 42, gold);
    tile.line(32, 34, 36, 42, gold);
    tile.rect(13, 41, 2, 2, white);
    tile.rect(36, 41, 2, 2, white);
  } else {
    tile.line(18, 34, 22, 44, ink);
    tile.line(32, 34, 30, 44, ink);
  }
  for (const [part, x, y] of [
    ['helmet', 25, 27],
    ['saddle', 78, 36],
    ['bell', 108, 28],
    ['brake', 119, 35],
    ['reflector', 71, 41],
    ['chain', 77, 65],
    ['tires', 129, 75],
  ] as const) {
    const [a, b] = pins[part];
    tile.line(a, b, x, y, ink, 3);
    tile.line(a, b, x, y, white);
  }
  const ctx = canvas.getContext('2d')!;
  ctx.putImageData(tile.image, 0, 0);
  const bike = document.createElement('canvas');
  previewBike(bike, color, outfit, inspection);
  ctx.drawImage(bike, 40, 20);
}
