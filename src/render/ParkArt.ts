import type { GameObjects } from 'phaser';

/** Decorations the handlebar view shows as upright sprites, in map pixels. */
export const standingKinds: readonly string[] = [
  'playground',
  'open-air-stage',
  'youth-group',
];
export type StandingDecoration = {
  kind: string;
  x: number;
  y: number;
  variant: number;
};

type Bounds = { x: number; y: number; width: number; height: number };

const jackets = [0xef7d57, 0x41a6f6, 0xa7f070, 0xb13e53, 0xffcd75, 0x5d275d];
const hair = [0x1a1c2c, 0x5a3a2e, 0xe8c39e, 0xa65e46];

/** Housing-estate playground seen from above: fence, rubber mat and sand. */
export function drawPlayground(
  art: GameObjects.Graphics,
  { x, y, width, height }: Bounds,
) {
  art
    .fillStyle(0x254c44, 0.32)
    .fillRect(x + 3, y + 4, width, height)
    .fillStyle(0x566c86)
    .fillRect(x, y, width, height)
    .fillStyle(0xb13e53)
    .fillRect(x + 2, y + 2, width - 4, height - 4);
  // Rubber tiles under the swings and the slide.
  for (let dx = 2; dx < width - 4; dx += 8)
    for (let dy = 2; dy < height - 4; dy += 8)
      if ((dx + dy) % 16 === 4)
        art.fillStyle(0xa65e46).fillRect(x + dx, y + dy, 8, 8);
  // Sandpit with a toy bucket on the right.
  const sandX = x + width - 46;
  art
    .fillStyle(0xb86f50)
    .fillRect(sandX, y + 6, 40, height - 12)
    .fillStyle(0xf0dca8)
    .fillRect(sandX + 3, y + 9, 34, height - 18)
    .fillStyle(0xe8c39e)
    .fillRect(sandX + 8, y + 14, 9, 4)
    .fillRect(sandX + 20, y + height - 20, 11, 4)
    .fillStyle(0x41a6f6)
    .fillRect(sandX + 24, y + 13, 5, 5)
    .fillStyle(0xffcd75)
    .fillRect(sandX + 10, y + height - 17, 4, 4);
  // Swing frame with two seats on chains.
  const swingX = x + 10;
  art
    .fillStyle(0x333c57)
    .fillRect(swingX, y + 8, 4, height - 16)
    .fillRect(swingX + 34, y + 8, 4, height - 16)
    .fillStyle(0x94b0c2)
    .fillRect(swingX, y + height / 2 - 2, 38, 3);
  for (const seat of [10, 24])
    art
      .fillStyle(0xc0cbdc)
      .fillRect(swingX + seat, y + height / 2 - 1, 1, 10)
      .fillRect(swingX + seat + 5, y + height / 2 - 1, 1, 10)
      .fillStyle(0xffcd75)
      .fillRect(swingX + seat - 1, y + height / 2 + 8, 8, 4);
  // Slide: ladder, platform and a shiny chute.
  const slideX = swingX + 52;
  art
    .fillStyle(0x333c57)
    .fillRect(slideX, y + 8, 14, 14)
    .fillStyle(0x41a6f6)
    .fillRect(slideX + 2, y + 10, 10, 10)
    .fillStyle(0x94b0c2);
  for (let rung = 0; rung < 3; rung++)
    art.fillRect(slideX + 3, y + 23 + rung * 4, 8, 1);
  art
    .fillStyle(0xef7d57)
    .fillRect(slideX + 14, y + 12, 26, 7)
    .fillStyle(0xffcd75)
    .fillRect(slideX + 16, y + 14, 22, 2)
    .fillStyle(0xb86f50)
    .fillRect(slideX + 38, y + 10, 6, 11);
  // A seesaw below the slide, if the plot is wide enough.
  if (width >= 150)
    art
      .fillStyle(0x333c57)
      .fillRect(slideX + 16, y + height - 14, 4, 6)
      .fillStyle(0x38b764)
      .fillRect(slideX + 2, y + height - 13, 32, 4)
      .fillStyle(0x1a1c2c)
      .fillRect(slideX + 2, y + height - 14, 3, 6)
      .fillRect(slideX + 31, y + height - 14, 3, 6);
  // Low fence posts round the edge, open on the left for the gate.
  for (let dx = 4; dx < width - 2; dx += 10)
    art
      .fillStyle(0xf4f4f4)
      .fillRect(x + dx, y - 1, 2, 3)
      .fillRect(x + dx, y + height - 2, 2, 3);
  for (let dy = 14; dy < height - 2; dy += 10)
    art.fillStyle(0xf4f4f4).fillRect(x + width - 2, y + dy, 3, 2);
}

/** Small open-air stage facing the path, with speakers and a light rig. */
export function drawOpenAirStage(
  art: GameObjects.Graphics,
  { x, y, width, height }: Bounds,
) {
  const deck = y + 14;
  art
    .fillStyle(0x254c44, 0.38)
    .fillRect(x + 4, y + 6, width, height)
    .fillStyle(0x333c57)
    .fillRect(x, y, width, height)
    .fillStyle(0x5a3a2e)
    .fillRect(x + 3, deck, width - 6, height - 17)
    .fillStyle(0xb86f50);
  for (let dy = deck + 2; dy < y + height - 4; dy += 6)
    art.fillRect(x + 5, dy, width - 10, 4);
  // Back wall and the roof truss over the deck.
  art
    .fillStyle(0x1a1c2c)
    .fillRect(x, y, width, 12)
    .fillStyle(0x566c86)
    .fillRect(x + 2, y + 2, width - 4, 8)
    .fillStyle(0x94b0c2);
  for (let dx = 6; dx < width - 6; dx += 12)
    art.fillRect(x + dx, y + 4, 6, 1).fillRect(x + dx + 3, y + 7, 6, 1);
  for (const side of [x, x + width - 6])
    art
      .fillStyle(0x1a1c2c)
      .fillRect(side, y, 6, height)
      .fillStyle(0x94b0c2)
      .fillRect(side + 2, y + 2, 2, height - 4);
  // Speakers on both front corners.
  for (const side of [x + 8, x + width - 22])
    art
      .fillStyle(0x1a1c2c)
      .fillRect(side, y + height - 18, 14, 14)
      .fillStyle(0x566c86)
      .fillCircle(side + 7, y + height - 11, 4)
      .fillStyle(0x333c57)
      .fillCircle(side + 7, y + height - 11, 2);
  // Light rig, a drum kit and a microphone stand.
  const lights = [0xff77a8, 0x73eff7, 0xffcd75, 0xa7f070];
  lights.forEach((color, i) => {
    art
      .fillStyle(color)
      .fillRect(x + 14 + Math.round(((width - 34) * i) / 3), y + 9, 6, 4);
  });
  const mid = x + width / 2;
  art
    .fillStyle(0xf4f4f4)
    .fillCircle(mid - 18, deck + 14, 6)
    .fillStyle(0xc0cbdc)
    .fillCircle(mid - 18, deck + 14, 3)
    .fillStyle(0xffcd75)
    .fillCircle(mid - 29, deck + 10, 3)
    .fillCircle(mid - 8, deck + 9, 3)
    .fillStyle(0x1a1c2c)
    .fillRect(mid + 12, deck + 8, 2, 16)
    .fillStyle(0xc0cbdc)
    .fillRect(mid + 11, deck + 6, 4, 3);
  // Steps down to the grass, so the stage reads as walkable but not a path.
  art.fillStyle(0xc0cbdc).fillRect(mid - 8, y + height - 3, 16, 3);
}

/** A few teenagers sitting on the grass in a loose circle. */
export function drawYouthGroup(
  art: GameObjects.Graphics,
  x: number,
  y: number,
  variant: number,
) {
  art.fillStyle(0x254c44, 0.3).fillEllipse(x + 1, y + 2, 34, 22, 16);
  // A picnic blanket, then three or four sitters round it.
  art
    .fillStyle(variant % 2 ? 0x3b5dc9 : 0xb13e53)
    .fillRect(x - 8, y - 5, 16, 10)
    .fillStyle(0xf4f4f4)
    .fillRect(x - 8, y - 1, 16, 2);
  if (variant % 3 === 0) art.fillStyle(0xffcd75).fillRect(x - 3, y - 3, 6, 4);
  else art.fillStyle(0xa7f070).fillRect(x + 2, y - 3, 3, 5);
  const seats = [
    [-13, -6],
    [12, -7],
    [-11, 8],
    [13, 7],
  ] as const;
  const count = 3 + (variant % 2);
  for (let i = 0; i < count; i++) {
    const [dx, dy] = seats[i]!;
    const jacket = jackets[(variant + i * 2) % jackets.length]!;
    art
      .fillStyle(0x1a1c2c)
      .fillCircle(x + dx, y + dy, 6)
      .fillStyle(jacket)
      .fillCircle(x + dx, y + dy, 5)
      .fillStyle(0xe8c39e)
      .fillCircle(x + dx, y + dy - 1, 3)
      .fillStyle(hair[(variant + i) % hair.length]!)
      .fillRect(x + dx - 3, y + dy - 4, 6, 2);
  }
  // One of them strums a guitar.
  if (variant % 2 === 0)
    art
      .fillStyle(0xb86f50)
      .fillEllipse(x - 13, y + 1, 7, 5, 10)
      .fillStyle(0x5a3a2e)
      .fillRect(x - 13, y - 1, 9, 1);
}
