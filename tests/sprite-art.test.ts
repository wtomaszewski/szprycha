import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { PNG } from 'pngjs';
import { streetArt } from '../tools/street-art';
import { parse } from 'yaml';
import manifest from '../assets/manifest.json';
import { dialogueFileSchema, portraitEmotions } from '../src/content/dialogues';
import { portraitArt } from '../tools/portrait-art';
import { encodeSprite, spriteArt, Tile } from '../tools/sprite-art';
import {
  drawRider,
  drawWaterPose,
  helmets,
} from '../src/render/riderGenerator';
import { paints, patterns, decals, rewards } from '../src/content/workshop';
import { encodeSpriteSheet } from '../tools/sprite-png';
import {
  helmetColors,
  idleRiderPose,
  riderLooks,
  riderPoses,
  pedalFrames,
  pedestrianDirections,
  pedestrianSeasonRows,
  riderDirections,
  riderFrame,
  riderPose,
  spriteDirection,
  spriteSheets,
  vehicleFrame,
  walkFrames,
} from '../src/render/spriteFrames';

const generated = spriteArt();

test('M14 street sprites reproduce the local atlas in the project palette', () => {
  const sheet = streetArt();
  expect(
    PNG.sync
      .write(sheet)
      .equals(readFileSync('assets/generated/street-events.png')),
  ).toBe(true);
  expect(manifest.assets.find((a) => a.id === 'street-events')).toMatchObject({
    width: sheet.width,
    height: sheet.height,
    frames: 6,
  });
  const palette = new Set(
    readFileSync('assets/palette.hex', 'utf8')
      .trim()
      .split('\n')
      .map((code) => parseInt(code.slice(1), 16)),
  );
  const colors = new Set<number>();
  for (let i = 0; i < sheet.data.length; i += 4)
    if (sheet.data[i + 3]) colors.add(sheet.data.readUIntBE(i, 3));
  for (const color of colors) expect(palette.has(color)).toBe(true);
});

function frame(image: PNG, index: number, width: number, height: number) {
  const columns = image.width / width;
  const tile = new PNG({ width, height });
  PNG.bitblt(
    image,
    tile,
    (index % columns) * width,
    Math.floor(index / columns) * height,
    width,
    height,
    0,
    0,
  );
  return tile;
}

test('sprite generator reproduces the checked-in bytes and manifest grids', () => {
  const second = spriteArt();
  const palette = new Set(
    readFileSync('assets/palette.hex', 'utf8')
      .trim()
      .split('\n')
      .map((value) => Number.parseInt(value.slice(1), 16)),
  );
  for (const [id, [frameWidth, frameHeight, columns, rows]] of Object.entries(
    spriteSheets,
  )) {
    const key = id as keyof typeof generated;
    const image = generated[key];
    const file = `generated/${id}.png`;
    const directions =
      id === 'traffic-pedestrian'
        ? pedestrianDirections
        : id === 'rider' ||
            id === 'rider-lights' ||
            id === 'traffic-cyclist' ||
            id === 'traffic-escooter'
          ? riderDirections
          : 1;
    expect(manifest.assets.find((entry) => entry.id === id)).toMatchObject({
      file,
      frameWidth,
      frameHeight,
      width: columns * frameWidth,
      height: rows * frameHeight,
      frames: columns * rows,
      directions,
    });
    const encoded = encodeSpriteSheet(image);
    expect(image.data.equals(second[key].data), id).toBe(true);
    expect(PNG.sync.read(encoded).data.equals(image.data), id).toBe(true);
    expect(encoded.equals(readFileSync(`assets/${file}`)), id).toBe(true);
    for (let i = 0; i < image.data.length; i += 4)
      if (
        image.data[i + 3] &&
        !palette.has(
          (image.data[i]! << 16) |
            (image.data[i + 1]! << 8) |
            image.data[i + 2]!,
        )
      )
        throw new Error(
          `Sprite ${id} contains a color outside the project palette`,
        );
  }
}, 15_000);

test('all scooter outfits have a helmet with closed strap and 16 distinct directions', () => {
  const sheet = generated['traffic-escooter'];
  const poses = new Set<string>();
  for (const [row, helmet] of [0xffcd75, 0xf4f4f4, 0x73eff7].entries()) {
    const north = frame(sheet, row * riderDirections, 32, 32);
    const color = (x: number, y: number) =>
      north.data.readUIntBE((32 * y + x) * 4, 3);
    expect(color(14, 14)).toBe(helmet);
    for (let x = 12; x < 20; x++)
      expect(color(x, 10)).toBe(x === 15 || x === 16 ? 0xc0cbdc : 0x1a1c2c);
    for (let i = 0; i < riderDirections; i++)
      poses.add(
        frame(sheet, row * riderDirections + i, 32, 32).data.toString('hex'),
      );
  }
  expect(poses.size).toBe(3 * riderDirections);
});

test('pedal and walk cycles have distinct frames in every prescribed heading', () => {
  for (const [id, directions, strides, start, rows] of [
    ['rider', riderDirections, pedalFrames, idleRiderPose, 1],
    [
      'traffic-cyclist',
      riderDirections,
      pedalFrames,
      0,
      spriteSheets['traffic-cyclist'][3] / pedalFrames,
    ],
    [
      'traffic-pedestrian',
      pedestrianDirections,
      walkFrames,
      0,
      (2 * pedestrianSeasonRows) / walkFrames,
    ],
  ] as const) {
    const [width, height] = spriteSheets[id];
    const image = generated[id];
    for (let row = 0; row < rows; row++) {
      const looks = new Set<string>();
      for (let direction = 0; direction < directions; direction++) {
        const frames = Array.from({ length: strides }, (_, stride) => {
          const index =
            (start + row * strides + stride) * directions + direction;
          return frame(image, index, width, height).data.toString('hex');
        });
        looks.add(frames[0]!);
        expect(
          new Set(frames).size,
          `${id}, row ${row}, heading ${direction}`,
        ).toBe(strides);
      }
      expect(looks.size, id).toBe(directions);
    }
  }
  expect(spriteDirection(-Math.PI / 2, riderDirections)).toBe(0);
  expect(spriteDirection(0, riderDirections)).toBe(4);
  expect(spriteDirection((3 * Math.PI) / 2, riderDirections)).toBe(0);
  const helmets = helmetColors.map((_, index) =>
    frame(
      generated.rider,
      riderFrame(index, idleRiderPose, 0),
      32,
      32,
    ).data.toString('hex'),
  );
  expect(new Set(helmets).size).toBe(helmetColors.length);
  const warm = frame(generated['traffic-pedestrian'], 0, 24, 24);
  const winter = frame(
    generated['traffic-pedestrian'],
    pedestrianSeasonRows * pedestrianDirections,
    24,
    24,
  );
  expect(warm.data.equals(winter.data)).toBe(false);
});

test('every dialogue character has a deterministic 64×64 sheet with five distinct emotions', () => {
  const { postacie } = dialogueFileSchema.parse(
    parse(readFileSync('content/dialogi/postacie.yaml', 'utf8')),
  );
  const portraits = portraitArt();
  const repeat = new Map(portraitArt());
  expect(portraits.map(([id]) => id).sort()).toEqual(
    postacie.map(({ id }) => id).sort(),
  );
  for (const [id, image] of portraits) {
    const file = `generated/portraits/${id}.png`;
    expect(
      manifest.assets.find((entry) => entry.id === `portrait-${id}`),
    ).toMatchObject({
      file,
      frameWidth: 64,
      frameHeight: 64,
      width: 64 * portraitEmotions.length,
      height: 64,
      frames: portraitEmotions.length,
      directions: 1,
    });
    expect(encodeSprite(image).equals(encodeSprite(repeat.get(id)!)), id).toBe(
      true,
    );
    expect(encodeSprite(image).equals(readFileSync(`assets/${file}`)), id).toBe(
      true,
    );
    const faces = portraitEmotions.map((_, index) =>
      frame(image, index, 64, 64).data.toString('hex'),
    );
    expect(new Set(faces).size, id).toBe(portraitEmotions.length);
  }
});

test('simulated maneuvers select the expected front and rear lamp colors', () => {
  const pixel = (index: number, x: number, y: number) => {
    const { data } = frame(generated['traffic-car'], index, 32, 48);
    const at = (y * 32 + x) * 4;
    return data.toString('hex', at, at + 3);
  };
  const left = vehicleFrame(0, true, 'left', true);
  const right = vehicleFrame(0, false, 'right', true);
  expect(pixel(left, 7, 9)).toBe('feae34');
  expect(pixel(left, 23, 41)).toBe('e43b44');
  expect(pixel(right, 23, 42)).toBe('feae34');
  expect(pixel(vehicleFrame(0, false, 'right', false), 23, 42)).toBe('b13e53');
});

test('the atlases contain both full signals, intermediate reaches and three glance angles', () => {
  const tile = (signal: number, glance = 0) =>
    frame(
      generated.rider,
      riderFrame(0, riderPose(0, signal, glance, false, -1), 0),
      32,
      32,
    );
  const alpha = (image: PNG, x: number, y: number) =>
    image.data[(y * 32 + x) * 4 + 3];
  const neutral = tile(0);
  for (const [signal, x] of [
    [-1, 4],
    [1, 28],
  ] as const) {
    const full = tile(signal);
    const half = tile(signal / 2);
    expect(alpha(full, x, 13)).toBe(255);
    expect(alpha(half, x, 13)).toBe(0);
    expect(alpha(neutral, x, 13)).toBe(0);
    expect(half.data.equals(neutral.data)).toBe(false);
  }
  expect(
    new Set([0, 0.5, 1].map((g) => tile(0, g).data.toString('hex'))).size,
  ).toBe(3);
});

test('the workshop keeps paint and pattern distinct for each free helmet and direction', () => {
  for (const color of helmetColors) {
    const variations = new Map<number, Set<string>>();
    for (const rama of [undefined, ...paints]) {
      for (const kask of [undefined, ...patterns]) {
        const tile = new Tile(32, 32);
        drawRider(tile, idleRiderPose, 0, helmets[color], { rama, kask });
        const strip = new PNG({ width: 32 * riderDirections, height: 32 });
        tile.writeDirections(strip, 0, riderDirections);
        for (let i = 0; i < riderDirections; i++) {
          const pixels = frame(strip, i, 32, 32).data;
          if (!rama && !kask)
            expect(
              pixels.equals(
                frame(
                  generated.rider,
                  riderFrame(helmetColors.indexOf(color), idleRiderPose, i),
                  32,
                  32,
                ).data,
              ),
            ).toBe(true);
          const seen = variations.get(i) ?? new Set<string>();
          seen.add(pixels.toString('hex'));
          variations.set(i, seen);
        }
      }
    }
    for (const seen of variations.values())
      expect(seen.size).toBe((paints.length + 1) * (patterns.length + 1));
  }
});

test('every frame decal is distinct in all 16 directions, even with the default frame', () => {
  const designs = [undefined, ...decals, ...rewards];
  const directions = Array.from(
    { length: riderDirections },
    () => new Set<string>(),
  );
  for (const naklejka of designs) {
    const tile = new Tile(32, 32);
    drawRider(tile, idleRiderPose, 0, helmets.gold, { naklejka });
    const strip = new PNG({ width: 32 * riderDirections, height: 32 });
    tile.writeDirections(strip, 0, riderDirections);
    directions.forEach((seen, i) =>
      seen.add(frame(strip, i, 32, 32).data.toString('hex')),
    );
  }
  for (const seen of directions) expect(seen.size).toBe(designs.length);
});

test('every rider look keeps the helmet in riding, walking and water poses', () => {
  const helmet = Buffer.from([0xff, 0xcd, 0x75, 255]);
  for (const look of riderLooks) {
    for (let pose = 0; pose < riderPoses; pose++) {
      const tile = new Tile(32, 32);
      drawRider(tile, pose, look, helmets.gold);
      expect(tile.image.data.includes(helmet)).toBe(true);
    }
    for (let pose = 0; pose < 15; pose++) {
      const tile = new Tile(32, 32);
      drawWaterPose(tile, helmets.gold, pose, look);
      expect(tile.image.data.includes(helmet)).toBe(true);
    }
  }
});
