import type { Portrait } from '../content/avatars';
import { drawPortrait, portraitSize, type PortraitDesign } from './portraitArt';
import { drawDecal } from './decals';
import { trailColors } from './TireTrail';
import type { Item, Outfit } from '../content/workshop';
import { PixelTile } from './PixelTile';
import { framePaint, helmets } from './riderGenerator';
import type { HelmetColor } from './spriteFrames';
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
  purple,
  mint,
  skin,
  teal,
  blue,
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
  tile.oval(4, 6, 15, 14, id === 'bellGlass' ? cyan : tan);
  tile.rect(2, 15, 19, 6, ink);
  tile.rect(3, 16, 17, 1, steel);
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
) {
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
  tile.line(25, 44, 49, 47, steel);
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
  tile.bevel(31, 14, 15, 5, ink);
  tile.rect(33, 14, 9, 1, steel);
  tile.oval(44, 39, 11, 11, ink);
  tile.oval(46, 41, 7, 7, steel);
  tile.line(48, 43, 54, 49, ink, 2);
  tile.rect(52, 50, 8, 2, gold);
  tile.line(65, 13, 72, 8, ink, 3);
  tile.rect(68, 8, 12, 3, ink);
  tile.rect(73, 8, 6, 1, steel);
  tile.oval(66, 5, 5, 5, gold);
  tile.rect(70, 16, 4, 3, white);
  tile.rect(30, 20, 5, 3, orange);
  if (outfit.naklejka) drawDecal(tile, outfit.naklejka, 54, 25, 2);
  if (outfit.slad)
    for (let i = 0; i < 6; i++)
      tile.rect(1 + i * 4, 57, 3, 3, trailColors[outfit.slad], 45 + i * 42);
  helmet(tile, 26, 0, color, outfit.kask);
  canvas.getContext('2d')!.putImageData(tile.image, 0, 0);
}
