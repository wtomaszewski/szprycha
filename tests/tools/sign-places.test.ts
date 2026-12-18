import { readFile } from 'node:fs/promises';
import { describe, expect, test } from 'vitest';
import { parse } from 'yaml';
import {
  exhibitBoard,
  exhibitFootprint,
  safePhotoSpot,
} from '../../src/gameplay/signPhoto';
import { WorldModel } from '../../src/rules/world/WorldModel';
import { readMaps } from '../../tools/maps';
import { checkSignPlaces, signPlaces } from '../../tools/sign-places';

interface TiledObject {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  properties?: { name: string; value: unknown }[];
}
interface TiledLayer {
  name: string;
  objects?: TiledObject[];
}

const { znaki } = parse(await readFile('content/znaki.yaml', 'utf8')) as {
  znaki: { kod: string }[];
};
const codes = znaki.map(({ kod }) => kod);
const {
  silnik: { kafel_m },
  album,
} = parse(await readFile('content/balans.yaml', 'utf8')) as {
  silnik: { kafel_m: number };
  album: { zasieg_zdjecia_m: number };
};
const source = await readFile('maps/miasteczko.tmj', 'utf8');
const tiled = () => JSON.parse(source) as { layers: TiledLayer[] };
const layer = (map: { layers: TiledLayer[] }, name: string) =>
  map.layers.find((entry) => entry.name === name)!.objects!;
const worlds = await readMaps('.', kafel_m);
const town = worlds.get('miasteczko')!;
const pixels = 1 / town.metersPerPixel;
const alleyCodes = [
  ...['A-1', 'A-2', 'A-5', 'A-6a', 'A-8', 'A-14', 'A-16', 'A-21', 'A-24'],
  ...['A-29', 'A-30', 'B-33', 'B-43', 'C-2', 'C-4', 'C-5', 'C-9', 'C-13a'],
  ...['C-16', 'D-2', 'D-6b', 'T-22', 'P-10', 'P-11', 'P-12', 'P-13', 'S-6'],
  'S-7',
];

function withTown(map: { layers: TiledLayer[] }) {
  return new Map([...worlds, ['miasteczko', new WorldModel(map, kafel_m)]]);
}

describe('Aleja znaków', () => {
  test('(a) every album sign has at least one place to photograph', () => {
    const places = signPlaces(worlds);
    for (const code of codes)
      expect(places[code]?.length ?? 0, code).toBeGreaterThan(0);
    expect(() => checkSignPlaces(worlds, codes)).not.toThrow();
    // The boards cover exactly the signs with no real road situation.
    for (const code of alleyCodes)
      expect(places[code], code).toEqual(['miasteczko/aleja']);
  });

  test('(b) validation fails for a missing place or a misplaced board', () => {
    const empty = tiled();
    layer(empty, 'exhibits').length = 0;
    expect(() => checkSignPlaces(withTown(empty), codes)).toThrow(
      `Signs with no place to photograph: ${alleyCodes.join(', ')}`,
    );
    const placements: [string, number, number][] = [
      ['roadway', 480, 900],
      ['cycle path', 624, 900],
      ['sidewalk edge by the roadway', 380, 900],
    ];
    for (const [where, x, y] of placements) {
      const map = tiled();
      Object.assign(layer(map, 'exhibits')[0]!, { x, y });
      expect(() => checkSignPlaces(withTown(map), codes), where).toThrow(
        'Map miasteczko: exhibit aleja-A-1 must stand on a sidewalk, pedestrian zone or park path, off crossings',
      );
    }
    // A crossing painted over the sidewalk is no place for a board either.
    const crossing = tiled();
    layer(crossing, 'crossings').push({
      name: 'test-zebra',
      x: 352,
      y: 880,
      width: 32,
      height: 40,
      properties: [
        { name: 'kind', value: 'pedestrian' },
        { name: 'axis', value: 'x' },
      ],
    });
    Object.assign(layer(crossing, 'exhibits')[0]!, { x: 368, y: 900 });
    expect(withTown(crossing).get('miasteczko')!.exhibits[0]!.y).toBeCloseTo(
      900 / pixels,
    );
    expect(() => checkSignPlaces(withTown(crossing), codes)).toThrow(
      'exhibit aleja-A-1 must stand on a sidewalk',
    );
    const foreign = tiled();
    layer(foreign, 'exhibits')[0]!.properties = [
      { name: 'code', value: 'X-1' },
    ];
    expect(() => checkSignPlaces(withTown(foreign), codes)).toThrow(
      'shows X-1 from outside the album',
    );
  });

  test('(d) boards stay out of the road signs and leave the rules world unchanged', () => {
    expect(town.exhibits.map(({ code }) => code)).toEqual(alleyCodes);
    const signIds = new Set(
      [...town.signs, ...town.signals].map(({ id }) => id),
    );
    const signCodes = new Set(
      [...town.signs, ...town.signals].map(({ code }) => code),
    );
    for (const exhibit of town.exhibits) {
      expect(signIds.has(exhibit.id), exhibit.id).toBe(false);
      expect(signCodes.has(exhibit.code), exhibit.code).toBe(false);
    }
    // Rule detectors, missions, NPC traffic and route checks read only these
    // fields; without the boards they are identical, so every rule scenario
    // on this map (tests/rules/*.yaml) gives the same verdicts as before.
    const without = tiled();
    without.layers = without.layers.filter(({ name }) => name !== 'exhibits');
    const plain = new WorldModel(without, kafel_m);
    expect(plain.exhibits).toEqual([]);
    expect({ ...town, exhibits: [] }).toEqual({ ...plain });
  });

  test('boards stand on the sidewalk, clear of signs, props and points of interest', () => {
    for (const exhibit of town.exhibits)
      for (const point of exhibitFootprint(exhibit, town.metersPerPixel))
        expect(safePhotoSpot(town, point), exhibit.id).toBe(true);
    const { halfWidth, top, bottom } = exhibitBoard;
    const boards = town.exhibits.map((exhibit) => ({
      id: exhibit.id,
      x: exhibit.x * pixels - halfWidth,
      y: exhibit.y * pixels - top,
      width: halfWidth * 2,
      height: top + bottom,
    }));
    const map = tiled();
    const clear = [
      // Road signs are drawn about 20 px around their anchor.
      ...[...town.signs, ...town.signals].map(({ id, x, y }) => ({
        id,
        x: x * pixels - 20,
        y: y * pixels - 20,
        width: 40,
        height: 40,
      })),
      ...[...layer(map, 'props'), ...layer(map, 'pois')].map(
        ({ name, x, y, width, height }) => ({
          id: name,
          x: x - 8,
          y: y - 8,
          width: width + 16,
          height: height + 16,
        }),
      ),
    ];
    for (const board of boards)
      for (const other of [...clear, ...boards]) {
        if (other === board) continue;
        const overlap =
          board.x < other.x + other.width &&
          other.x < board.x + board.width &&
          board.y < other.y + other.height &&
          other.y < board.y + board.height;
        expect(overlap, `${board.id} covers ${other.id}`).toBe(false);
      }
  });

  test('form one walk in album order, reached on foot from the tutorial start', () => {
    // Consecutive boards are within camera range of each other, so the alley
    // reads as one place (the widest gaps keep a lamp, a tree, B-2 and B-20
    // clear).
    for (let i = 1; i < town.exhibits.length; i++) {
      const a = town.exhibits[i - 1]!;
      const b = town.exhibits[i]!;
      expect(
        Math.hypot(a.x - b.x, a.y - b.y),
        `${a.code} → ${b.code}`,
      ).toBeLessThanOrEqual(album.zasieg_zdjecia_m);
    }
    // Flood the pedestrian surfaces on an 8 px grid from the sidewalk beside
    // the tutorial start, never touching a roadway, cycle path or crossing.
    const start = town.pois.get('tutorial_start')!;
    const step = 8;
    const key = (x: number, y: number) => `${x},${y}`;
    const walkable = (x: number, y: number) =>
      safePhotoSpot(town, { x: x / pixels, y: y / pixels });
    const first = { x: 368, y: Math.round((start.y * pixels) / step) * step };
    expect(walkable(first.x, first.y)).toBe(true);
    expect(Math.abs(first.x - start.x * pixels)).toBeLessThan(64);
    const seen = new Set([key(first.x, first.y)]);
    const queue = [first];
    while (queue.length) {
      const { x, y } = queue.pop()!;
      for (const [dx, dy] of [
        [step, 0],
        [-step, 0],
        [0, step],
        [0, -step],
      ] as const) {
        const next = { x: x + dx, y: y + dy };
        if (
          next.x < 0 ||
          next.y < 0 ||
          next.x > 800 ||
          next.y > 1400 ||
          seen.has(key(next.x, next.y)) ||
          !walkable(next.x, next.y)
        )
          continue;
        seen.add(key(next.x, next.y));
        queue.push(next);
      }
    }
    for (const exhibit of town.exhibits) {
      const x = Math.floor((exhibit.x * pixels) / step) * step;
      const y = Math.floor((exhibit.y * pixels) / step) * step;
      const reached = [0, step].some((dx) =>
        [0, step].some((dy) => seen.has(key(x + dx, y + dy))),
      );
      expect(reached, exhibit.id).toBe(true);
    }
  });
});
