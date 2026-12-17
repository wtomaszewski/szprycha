import type { Outfit } from '../content/workshop';
import type { PixelTile } from './PixelTile';
import { cyan, gold, ink, mint, pink, white } from './spritePalette.ts';

type Decal = NonNullable<Outfit['naklejka']>;

// Five pixels fit between the saddle and the rear reflector. Use the same
// silhouettes at integer scales on the handlebar, fitting stand and shop tiles.
const motifs: Record<Decal, [number, ...number[]]> = {
  star: [gold, 0b00100, 0b11111, 0b01110, 0b01010, 0b10001],
  bolt: [cyan, 0b00110, 0b01100, 0b11111, 0b00110, 0b01100],
  heart: [pink, 0b01010, 0b11111, 0b11111, 0b01110, 0b00100],
  leaf: [mint, 0b00111, 0b01111, 0b11011, 0b10110, 0b10000],
  slonce: [gold, 0b10101, 0b01110, 0b11111, 0b01110, 0b10101],
  ksiezyc: [gold, 0b01110, 0b11000, 0b11000, 0b11001, 0b01110],
  sniezynka: [white, 0b10001, 0b01010, 0b11111, 0b01010, 0b10001],
  sezon: [gold, 0b10101, 0b11111, 0b01110, 0b00000, 0b01110],
};

export function drawDecal(
  tile: PixelTile,
  id: Decal,
  x: number,
  y: number,
  scale = 1,
) {
  const motif = motifs[id];
  tile.bevel(x - scale, y - scale, 7 * scale, 7 * scale, ink);
  for (let row = 0; row < 5; row++)
    for (let col = 0; col < 5; col++)
      if (motif[row + 1]! & (16 >> col))
        tile.rect(x + col * scale, y + row * scale, scale, scale, motif[0]);
}
