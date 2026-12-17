import { drawDecal } from './decals.ts';
import {
  ink,
  shadow,
  gray,
  steel,
  white,
  gold,
  orange,
  amber,
  red,
  burgundy,
  cyan,
  blue,
  royal,
  navy,
  green,
  mint,
  teal,
  pink,
  purple,
  cream,
  skin,
  tan,
} from './spritePalette.ts';
import {
  pedalFrames,
  signalStages,
  ridingPoses,
  walkFrames,
} from './spriteFrames.ts';
import type { Outfit } from '../content/workshop';
import type { PixelTile } from './PixelTile';
export const framePaint = { lime: mint, coral: red };
const riderPaint = [
  [burgundy, orange, gold, steel, skin],
  [teal, green, mint, steel, tan],
  [navy, blue, cyan, mint, skin],
  [purple, pink, cream, steel, tan],
] as const;
export const helmets = { gold, blue, pink };
export const helmetShade = new Map([
  [gold, amber],
  [blue, royal],
  [pink, burgundy],
  [white, steel],
  [mint, green],
]);

function bicycle(tile: PixelTile, x: number, frameColor: number) {
  tile.oval(x - 1, 5, 6, 23, ink, 92);
  for (const y of [5, 20]) {
    tile.bevel(x - 2, y, 5, 7, ink);
    tile.rect(x, y + 1, 2, 5, shadow);
    tile.rect(x, y + 2, 1, 3, gray);
  }
  tile.rect(x - 1, 8, 3, 16, ink);
  tile.rect(x, 8, 1, 16, frameColor);
  tile.rect(x - 5, 8, 11, 3, ink);
  tile.rect(x - 4, 8, 9, 1, steel);
  tile.bevel(x - 2, 17, 5, 5, ink);
  tile.rect(x - 1, 17, 3, 2, gray);
  tile.rect(x, 6, 1, 2, steel);
  tile.rect(x - 1, 24, 3, 1, burgundy);
}

// Foot positions through one crank revolution. The second component
// widens the knee as it rises, keeping the legs recognizable from above.
const crank = [
  [3, 0],
  [2, 1],
  [-2, 1],
  [-3, 0],
  [-2, -1],
  [2, -1],
] as const;
export const gait = [
  [3, 0],
  [2, 1],
  [-1, 2],
  [-3, 0],
  [-2, 1],
  [1, 2],
] as const;

export function riderLayout(pose: number) {
  const walking = pose >= ridingPoses && pose < ridingPoses + walkFrames;
  const dismount = pose - ridingPoses - walkFrames;
  return {
    walking,
    dismount,
    bikeX: walking ? 10 : dismount >= 0 ? 14 - 3 * dismount : 16,
    bodyX: walking ? 21 : dismount >= 0 ? 18 + 2 * dismount : 16,
  };
}

export function drawRider(
  tile: PixelTile,
  pose: number,
  palette: number,
  helmet: number,
  outfit: Outfit = {},
) {
  const [shade, shirt, bright, frame, complexion] = riderPaint[palette]!;
  const { walking, dismount, bikeX, bodyX } = riderLayout(pose);
  const onFoot = walking || dismount >= 0;
  const cycle = walking
    ? (pose - ridingPoses) % walkFrames
    : pose % pedalFrames;
  const signal = onFoot
    ? 0
    : (Math.floor(pose / pedalFrames) % signalStages) - 2;
  const look = onFoot ? 0 : Math.floor(pose / (pedalFrames * signalStages));
  bicycle(tile, bikeX, frame);
  if (outfit.rama) {
    const paint = framePaint[outfit.rama];
    // Wider fork and rear stays remain visible around the rider and saddle.
    tile.rect(bikeX - 4, 8, 9, 2, paint);
    tile.rect(bikeX - 1, 6, 3, 2, paint);
    tile.rect(bikeX - 1, 10, 3, 14, paint);
    tile.bevel(bikeX - 3, 20, 7, 5, ink);
    tile.rect(bikeX - 2, 20, 5, 4, paint);
    tile.rect(bikeX - 1, 24, 3, 1, burgundy);
  }
  for (const side of [-1, 1]) {
    const stride = (walking ? gait : crank)[
      (cycle + (side === 1 ? 3 : 0)) % pedalFrames
    ]!;
    const footY = 21 + stride[0];
    const hip = bodyX + side * 2;
    const knee = hip + side * (onFoot ? 1 : 2 + stride[1]);
    tile.stroke(hip, 17, knee, footY - 1, 2.1, ink);
    tile.stroke(hip, 17, knee, footY - 1, 1.25, navy);
    tile.line(hip, 17, knee, footY - 1, royal);
    tile.oval(knee - 1, footY - 1, 4, 4, ink);
    tile.rect(knee, footY, 2, 1, steel);
  }
  const build = [0, 1, -1, 0][palette]!;
  tile.oval(bodyX - 5 - build, 11, 11 + build * 2, 9, ink);
  tile.oval(bodyX - 4 - build, 12, 9 + build * 2, 7, shade);
  tile.oval(bodyX - 4 - build, 11, 8 + build * 2, 6, shirt);
  tile.line(bodyX - 3, 13, bodyX - 1, 12, bright);
  tile.rect(bodyX - 1, 17, 4, 1, shade);
  for (const side of [-1, 1]) {
    const shoulder = bodyX + side * (4 + build);
    const reach = Math.sign(signal) === side ? Math.abs(signal) : 0;
    const holdingBike = !onFoot || side < 0;
    const handX = reach
      ? bodyX + side * (reach === 2 ? 12 : 8)
      : holdingBike
        ? bikeX + side * (onFoot ? -5 : 4)
        : bodyX + 5;
    const handY = reach === 2 ? 13 : reach === 1 ? 10 : holdingBike ? 9 : 17;
    const elbowX = reach === 2 ? bodyX + side * 8 : shoulder + side;
    const elbowY = reach === 2 ? 13 : holdingBike ? 11 : 15;
    tile.stroke(shoulder, 13, elbowX, elbowY, 2.1, ink);
    tile.stroke(elbowX, elbowY, handX, handY, 2.1, ink);
    tile.stroke(shoulder, 13, elbowX, elbowY, 1.3, shade);
    tile.stroke(elbowX, elbowY, handX, handY, 1.3, shirt);
    tile.line(shoulder, 12, elbowX, elbowY - 1, shirt);
    tile.oval(handX - 1, handY - 1, 3, 3, complexion);
    tile.rect(handX, handY + 1, 1, 1, tan);
  }
  if (palette !== 0) {
    tile.bevel(bodyX - 3, 15, 7, 5, ink);
    tile.bevel(bodyX - 2, 15, 5, 4, shade);
    tile.rect(bodyX - 1, 16, 3, 1, bright);
  }
  const headX = bodyX - look;
  const y = onFoot ? 7 : 6 + look;
  tile.oval(headX - 4, y, 9, 9, ink);
  tile.oval(headX - 3, y + 1, 7, 7, helmetShade.get(helmet) ?? amber);
  tile.oval(headX - 3, y, 6, 6, helmet);
  tile.line(headX - 2, y + 2, headX, y + 1, white);
  tile.line(headX + 1, y + 3, headX + 2, y + 3 - look, shadow);
  tile.line(headX, y + 5, headX + 1, y + 5 - look, shadow);
  if (outfit.kask === 'stripe') {
    tile.rect(headX - 1, y, 2, 7, ink);
    tile.rect(headX, y, 1, 7, white);
  } else if (outfit.kask === 'dots') {
    for (const dy of [1, 4])
      for (const dx of [-2, 1]) tile.rect(headX + dx, y + dy, 2, 2, navy);
  }
  if (look) {
    tile.rect(headX - 3, y + 5, 2, look, complexion);
    tile.rect(headX - 2, y + 5, 1, 1, shade);
  }
  if (outfit.naklejka) {
    drawDecal(tile, outfit.naklejka, bikeX - 2, 19);
    // Keep the painted stays visible on either side of the decal.
    if (outfit.rama) {
      const paint = framePaint[outfit.rama];
      tile.rect(bikeX - 3, 19, 1, 5, paint);
      tile.rect(bikeX + 3, 19, 1, 5, paint);
    }
    tile.rect(bikeX - 1, 24, 3, 1, burgundy);
  }
}
